import type { Metadata } from "next";
import { ForgotForm } from "@/components/forms/auth-forms";
export const metadata: Metadata = { title: "Reset password", robots: { index: false } };
export default function Forgot() { return (<><h1 className="display text-5xl">Reset password</h1><p className="mb-8 mt-3 text-[14px] text-graphite-500">Enter your email and we will send a reset link.</p><ForgotForm /></>); }
