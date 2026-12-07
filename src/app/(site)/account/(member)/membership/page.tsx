import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { evaluateMembership, membershipEligibility } from "@/lib/experience";
import { formatMoney, fromMinor } from "@/lib/money";

export const metadata: Metadata = { title: "Membership", robots: { index: false } };

export default async function Membership() {
  const user = await requireUser("/account/membership");
  const current = await evaluateMembership(user.id);
  const elig = await membershipEligibility(user.id);
  const spend = elig[0]?.spend ?? 0, xp = elig[0]?.xp ?? 0;
  return (
    <div>
      <h2 className="font-serif text-3xl">Your membership: {current?.tier.name ?? "Discover"}</h2>
      <p className="mt-2 text-[14px] text-graphite-500">{current?.source === "INVITED" ? "Granted by invitation from the house." : "Recognised automatically from your activity."} Tiers are never lowered automatically.</p>
      <dl className="mt-6 grid grid-cols-2 gap-y-2 text-[14px] sm:max-w-md"><dt className="text-graphite-500">Verified purchases</dt><dd>{formatMoney(fromMinor(spend), "INR")}</dd><dt className="text-graphite-500">Experience</dt><dd>{xp} XP</dd></dl>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {elig.map(({ tier, eligible }) => (
          <div key={tier.code} className={`border p-5 ${current?.tierCode === tier.code ? "border-forest" : "border-stone"}`}>
            <p className="font-serif text-2xl">{tier.name}</p>
            <p className="mt-1 text-[13px] text-graphite-500">{tier.invitationOnly ? "By invitation" : eligible ? "Eligible" : [tier.minSpend != null && `${formatMoney(tier.minSpend, "INR")} delivered`, tier.minXp != null && `${tier.minXp} XP`].filter(Boolean).join(" or ")}</p>
            <ul className="mt-3 space-y-1 text-[13px]">{tier.benefits.map((b) => <li key={b}>— {b}</li>)}</ul>
          </div>
        ))}
      </div>
      <p className="mt-6 text-[13px]"><Link href="/private-client" className="underline">How membership works</Link> · <Link href="/concierge/appointment?purpose=Private%20client" className="underline">Speak to an advisor</Link></p>
    </div>
  );
}
