import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { env } from "./env";

export type UploadKind = "image" | "document" | "media" | "model";

const SIGNATURES: { mime: string; ext: string; test: (b: Buffer) => boolean; kinds: UploadKind[] }[] = [
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, kinds: ["image", "document", "media"] },
  { mime: "image/png", ext: "png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), kinds: ["image", "document", "media"] },
  { mime: "image/webp", ext: "webp", test: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP", kinds: ["image", "document", "media"] },
  { mime: "application/pdf", ext: "pdf", test: (b) => b.subarray(0, 5).toString() === "%PDF-", kinds: ["document"] },
  { mime: "video/mp4", ext: "mp4", test: (b) => b.subarray(4, 8).toString() === "ftyp", kinds: ["media"] },
  { mime: "model/gltf-binary", ext: "glb", test: (b) => b.subarray(0, 4).toString() === "glTF", kinds: ["model"] },
];

const LIMITS: Record<UploadKind, number> = { image: 8 * 1024 * 1024, document: 10 * 1024 * 1024, media: 11 * 1024 * 1024, model: 25 * 1024 * 1024 };

/** Validate by magic bytes (never trust the client-provided MIME type or extension). */
export function sniff(buf: Buffer, kind: UploadKind) {
  const sig = SIGNATURES.find((s) => s.kinds.includes(kind) && s.test(buf));
  return sig ?? null;
}

export async function saveUpload(file: File, kind: UploadKind, folder = "general") {
  if (!file || file.size === 0) throw new Error("Empty file");
  if (file.size > LIMITS[kind]) throw new Error(`File too large (max ${Math.round(LIMITS[kind] / 1048576)} MB)`);
  const buf = Buffer.from(await file.arrayBuffer());
  const sig = sniff(buf, kind);
  if (!sig) throw new Error("Unsupported file type");
  const safeFolder = folder.replace(/[^a-z0-9-]/gi, "").slice(0, 40) || "general";
  const name = `${Date.now()}-${randomBytes(8).toString("hex")}.${sig.ext}`;
  const key = `${safeFolder}/${name}`;
  if (env.storage.driver === "r2" && env.storage.r2.bucket) {
    await putR2(key, buf, sig.mime);
    return { url: `${env.storage.r2.publicUrl.replace(/\/$/, "")}/${key}`, mime: sig.mime, size: buf.length };
  }
  const dir = path.join(process.cwd(), ".data", "uploads", safeFolder);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), buf);
  return { url: `/api/files/${key}`, mime: sig.mime, size: buf.length };
}

// ── Minimal S3 SigV4 PUT for Cloudflare R2 ──
const h = (s: string | Buffer) => createHash("sha256").update(s).digest("hex");
const hmac = (k: Buffer | string, s: string) => createHmac("sha256", k).update(s).digest();

async function putR2(key: string, body: Buffer, contentType: string) {
  const { accountId, accessKeyId, secret, bucket } = env.storage.r2;
  const host = `${accountId}.r2.cloudflarestorage.com`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const region = "auto";
  const payloadHash = h(body);
  const canonicalUri = `/${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`;
  const canonicalHeaders = `content-type:${contentType}\nhost:${host}\nx-amz-content-sha256:${payloadHash}\nx-amz-date:${amzDate}\n`;
  const signedHeaders = "content-type;host;x-amz-content-sha256;x-amz-date";
  const canonicalRequest = ["PUT", canonicalUri, "", canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${date}/${region}/s3/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, h(canonicalRequest)].join("\n");
  const kSigning = hmac(hmac(hmac(hmac(`AWS4${secret}`, date), region), "s3"), "aws4_request");
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex");
  const res = await fetch(`https://${host}${canonicalUri}`, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
    },
    body: new Uint8Array(body),
  });
  if (!res.ok) throw new Error(`R2 upload failed: ${res.status}`);
}
