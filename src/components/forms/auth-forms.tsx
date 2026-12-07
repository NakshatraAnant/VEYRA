"use client";
import { useRedirectOnSuccess } from "@/lib/hooks/use-redirect";
import { useHydrated } from "@/lib/hooks/use-hydrated";
import Link from "next/link";
import { useActionState } from "react";
import { login, register, requestPasswordReset, resetPassword } from "@/app/actions/auth";
import { Field, FormAlert } from "./field";
import type { FormState } from "@/lib/validation";

export function LoginForm({ next, area }: { next?: string; area?: "admin" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, null);
  useRedirectOnSuccess(state);
  const hydrated = useHydrated();
  return (
    <form action={action} className="space-y-5" data-testid="login-form">
      <FormAlert state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      {area && <input type="hidden" name="area" value={area} />}
      <Field name="email" label="Email" type="email" autoComplete="email" required />
      <Field name="password" label="Password" type="password" autoComplete="current-password" required />
      <button className="btn-primary w-full" disabled={pending || !hydrated} data-testid="login-submit">{pending ? "Signing in…" : "Sign in"}</button>
      {!area && <p className="text-center text-[13px]"><Link href="/account/forgot-password" className="underline">Forgot your password?</Link></p>}
    </form>
  );
}

export function RegisterForm({ next, referral }: { next?: string; referral?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(register, null);
  useRedirectOnSuccess(state);
  const hydrated = useHydrated();
  const fe = state?.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5" data-testid="register-form">
      <FormAlert state={state} />
      <input type="hidden" name="next" value={next ?? ""} />
      {referral && <><input type="hidden" name="ref" value={referral} /><p className="text-[13px] text-graphite-500">You were invited by a VEYRA client (code {referral}).</p></>}
      <Field name="name" label="Full name" autoComplete="name" required error={fe.name} />
      <Field name="email" label="Email" type="email" autoComplete="email" required error={fe.email} />
      <Field name="password" label="Password" type="password" autoComplete="new-password" required error={fe.password} hint="At least 10 characters, including a letter and a number" />
      <label className="flex items-start gap-3 text-[13px] text-graphite"><input type="checkbox" name="marketingConsent" className="mt-0.5 accent-onyx" />I would like to receive occasional news from VEYRA (optional — you can unsubscribe at any time).</label>
      <button className="btn-primary w-full" disabled={pending || !hydrated} data-testid="register-submit">{pending ? "Creating account…" : "Create account"}</button>
      <p className="text-[12px] text-graphite-500">By creating an account you agree to our <Link href="/policies/terms" className="underline">Terms</Link> and <Link href="/policies/privacy" className="underline">Privacy Policy</Link>.</p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, null);
  useRedirectOnSuccess(state);
  const hydrated = useHydrated();
  return (
    <form action={action} className="space-y-5">
      <FormAlert state={state} />
      <Field name="email" label="Email" type="email" required />
      <button className="btn-primary w-full" disabled={pending || !hydrated}>{pending ? "Sending…" : "Send reset link"}</button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(resetPassword, null);
  useRedirectOnSuccess(state);
  const hydrated = useHydrated();
  if (state?.ok) return <div className="space-y-4"><FormAlert state={state} /><Link href="/account/login" className="btn-primary w-full">Sign in</Link></div>;
  return (
    <form action={action} className="space-y-5">
      <FormAlert state={state} />
      <input type="hidden" name="token" value={token} />
      <Field name="password" label="New password" type="password" autoComplete="new-password" required error={state?.fieldErrors?.password} hint="At least 10 characters, including a letter and a number" />
      <button className="btn-primary w-full" disabled={pending || !hydrated}>{pending ? "Saving…" : "Set new password"}</button>
    </form>
  );
}
