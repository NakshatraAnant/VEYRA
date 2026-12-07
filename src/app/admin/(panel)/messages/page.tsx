import { prisma } from "@/lib/db";
import { requireStaff } from "@/lib/auth";
import { env } from "@/lib/env";
import { AdminHeader, fmtDate } from "@/components/admin/ui";

export const metadata = { title: "Messages" };

export default async function MessagesAdmin() {
  await requireStaff("settings.edit");
  const rows = await prisma.outboundMessage.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div>
      <AdminHeader title="Outbound messages" sub="Log of email, WhatsApp and CRM messages. Without a configured provider, messages are logged here (development) rather than delivered." />
      <div className="space-y-3">{rows.map((m) => (
        <details key={m.id} className="admin-card text-[13px]"><summary className="flex cursor-pointer flex-wrap justify-between gap-2"><span><strong>{m.channel}</strong> → {m.to} · {m.subject ?? m.body.slice(0, 60)}</span><span className={m.status === "SENT" ? "text-success" : m.status === "FAILED" ? "text-danger" : "text-champagne-700"}>{m.status} · {fmtDate(m.createdAt, true)}</span></summary>
          {/* Bodies may contain one-time links. They are shown only outside production. */}
          <pre className="mt-3 whitespace-pre-wrap break-all bg-ivory-50 p-3 text-[12px]">{env.isProd ? "[hidden in production]" : m.body}</pre>{m.error && <p className="mt-2 text-danger">{m.error}</p>}
        </details>))}
        {!rows.length && <p className="text-[13px] text-graphite-500">No messages yet.</p>}
      </div>
    </div>
  );
}
