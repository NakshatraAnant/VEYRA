import type { Metadata } from "next";
import { ResetForm } from "@/components/forms/auth-forms";
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return (<><h1 className="display text-5xl">New password</h1><div className="mt-8"><ResetForm token={token} /></div></>);
}
