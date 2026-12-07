import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/forms/auth-forms";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (<><h1 className="display text-5xl">Sign in</h1><p className="mb-8 mt-3 text-[14px] text-graphite-500">New to VEYRA? <Link href={`/account/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="underline">Create an account</Link></p><LoginForm next={next} /></>);
}
