import { ORDER_STATUS_LABEL } from "@/lib/status";
import type { OrderStatus } from "@prisma/client";

export function OrderTimeline({ history }: { history: { id: string; to: OrderStatus; note: string | null; createdAt: Date }[] }) {
  return (
    <ol className="relative space-y-6 border-l border-ivory-300 pl-6" data-testid="order-timeline">
      {history.map((h) => (
        <li key={h.id} className="relative">
          <span className="absolute -left-[29px] top-1 h-3 w-3 rotate-45 border border-champagne bg-ivory-50" />
          <p className="text-[14px] font-medium">{ORDER_STATUS_LABEL[h.to]}</p>
          <p className="text-[12px] text-graphite-500">{h.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}{h.note ? ` · ${h.note}` : ""}</p>
        </li>
      ))}
    </ol>
  );
}
