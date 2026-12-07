"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { verifyRazorpayPayment } from "@/app/actions/checkout";

declare global { interface Window { Razorpay?: new (o: Record<string, unknown>) => { open: () => void } } }

export function RazorpayButton({ number, t, client }: { number: string; t: string; client: Record<string, string | number> }) {
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null);
  const load = () => new Promise<void>((res, rej) => {
    if (window.Razorpay) return res();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => res();
    s.onerror = () => rej(new Error("Could not load payment window"));
    document.body.appendChild(s);
  });
  const pay = async () => {
    setErr(null);
    try {
      await load();
      const rz = new window.Razorpay!({
        key: client.key, order_id: client.order_id, amount: client.amount, currency: client.currency, name: "VEYRA", description: `Order ${number}`,
        prefill: { email: client.prefill_email, contact: client.prefill_contact, name: client.prefill_name }, theme: { color: "#0b0b0d" },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const v = await verifyRazorpayPayment({ number, t, ...r });
          if (v.ok) router.push(`/order/${number}?t=${t}`); else setErr(v.error ?? "Verification failed");
        },
      });
      rz.open();
    } catch (e) { setErr((e as Error).message); }
  };
  return <div><button onClick={pay} className="btn-primary w-full">Pay securely with Razorpay</button>{err && <p className="mt-3 text-[13px] text-danger">{err}</p>}</div>;
}
