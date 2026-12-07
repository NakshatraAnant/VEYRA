import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/forms/auth-forms";
export const metadata: Metadata = { title: "Create account", robots: { index: false } };
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string; ref?: string }> }) {
  const { next, ref } = await searchParams;
  return (<><h1 className="display text-5xl">Create account</h1><p className="mb-8 mt-3 text-[14px] text-graphite-500">Already have an account? <Link href="/account/login" className="underline">Sign in</Link></p><RegisterForm next={next} referral={ref && /^VEY-[0-9A-F]{8}$/.test(ref) ? ref : undefined} /></>);
}
