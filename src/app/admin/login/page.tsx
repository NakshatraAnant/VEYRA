import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isStaff } from "@/lib/rbac";
import { LoginForm } from "@/components/forms/auth-forms";
import { Logo } from "@/components/site/logo";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function AdminLogin() {
  const u = await getCurrentUser();
  if (u && isStaff(u.role)) redirect("/admin");
  return (
    <main className="grid min-h-screen place-items-center bg-onyx px-6">
      <div className="w-full max-w-sm bg-ivory p-8">
        <div className="mb-6 flex justify-center"><Logo /></div>
        <h1 className="text-center font-serif text-2xl">Staff sign in</h1>
        <p className="mb-6 mt-1 text-center text-[12px] text-graphite-500">Authorised VEYRA personnel only. Activity is audited.</p>
        <LoginForm next="/admin" area="admin" />
      </div>
    </main>
  );
}
