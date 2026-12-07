import { describe, expect, it } from "vitest";
import { decrypt, encrypt, hmacSha256Hex, safeEqual, sha256 } from "@/lib/crypto";
import { sniff } from "@/lib/storage";
import { verifyWebhookSignature } from "@/lib/payments/razorpay";
import { rateLimit } from "@/lib/rate-limit";
import { renderMarkdown } from "@/lib/markdown";

describe("crypto & signatures", () => {
  it("round-trips AES-GCM encryption and detects tampering", () => {
    const c = encrypt("Acct 1234 IFSC TEST0001");
    expect(c).not.toContain("1234");
    expect(decrypt(c)).toBe("Acct 1234 IFSC TEST0001");
    const tampered = c.slice(0, -4) + (c.endsWith("AAAA") ? "BBBB" : "AAAA");
    expect(() => decrypt(tampered)).toThrow();
  });
  it("verifies webhook HMAC signatures and rejects bad ones", () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const sig = hmacSha256Hex("whsec", body);
    expect(verifyWebhookSignature(body, sig, "whsec")).toBe(true);
    expect(verifyWebhookSignature(body + " ", sig, "whsec")).toBe(false);
    expect(verifyWebhookSignature(body, sig, "")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(sha256("x")).toHaveLength(64);
  });
});

describe("upload validation", () => {
  it("accepts files by magic bytes, not extension", () => {
    expect(sniff(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]), "image")?.mime).toBe("image/jpeg");
    expect(sniff(Buffer.from("%PDF-1.7"), "document")?.mime).toBe("application/pdf");
    expect(sniff(Buffer.from("%PDF-1.7"), "image")).toBeNull();
    expect(sniff(Buffer.from("<svg onload=alert(1)>"), "image")).toBeNull();
    expect(sniff(Buffer.from("MZ\x90\x00"), "document")).toBeNull();
  });
});

describe("rate limiting & sanitising", () => {
  it("limits after the configured number of hits", () => {
    const key = `t:${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60000).ok).toBe(true);
    expect(rateLimit(key, 3, 60000).ok).toBe(false);
  });
  it("strips scripts from markdown", () => {
    const html = renderMarkdown("Hello <script>alert(1)</script> <img src=x onerror=alert(1)> **bold**");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onerror");
    expect(html).toContain("<strong>bold</strong>");
  });
});
