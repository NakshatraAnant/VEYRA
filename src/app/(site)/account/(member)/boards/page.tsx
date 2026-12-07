import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { BoardForm } from "@/components/life/forms";
import { ActionButton } from "@/components/life/action-button";
import { deleteBoard, removeFromBoard, setBoardPublic } from "@/app/actions/experience";

export const metadata: Metadata = { title: "Style boards", robots: { index: false } };

export default async function Boards() {
  const user = await requireUser("/account/boards");
  const boards = await prisma.styleBoard.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { items: { include: { product: { include: { media: { take: 1, orderBy: { sortOrder: "asc" } } } } } } } });
  return (
    <div className="space-y-8">
      <h2 className="font-serif text-3xl">Style boards</h2>
      <BoardForm />
      <p className="text-[13px] text-graphite-500">Add pieces from any product page. Boards are private until you choose to share them.</p>
      {boards.map((b) => (
        <section key={b.id} className="border border-stone p-5" data-testid="board">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-serif text-2xl">{b.name}</h3>
            <div className="flex flex-wrap gap-2">
              <ActionButton action={setBoardPublic.bind(null, b.id, !b.isPublic)}>{b.isPublic ? "Make private" : "Share publicly"}</ActionButton>
              <ActionButton action={deleteBoard.bind(null, b.id)} confirm="Delete this board?">Delete</ActionButton>
            </div>
          </div>
          {b.isPublic && <p className="mt-2 text-[13px]">Share link: <Link href={`/boards/${b.shareToken}`} className="underline" data-testid="board-share">/boards/{b.shareToken}</Link></p>}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {b.items.map((i) => (
              <div key={i.id}>
                <Link href={`/product/${i.product.slug}`} className="block aspect-square bg-stone">{i.product.media[0] && <img src={i.product.media[0].url} alt={i.product.name} loading="lazy" className="h-full w-full object-cover" />}</Link>
                <p className="mt-1 text-[13px]">{i.product.name}</p>
                <ActionButton className="text-[12px] underline" action={removeFromBoard.bind(null, b.id, i.productId)}>Remove</ActionButton>
              </div>
            ))}
            {!b.items.length && <p className="col-span-full text-[13px] text-graphite-500">Empty board.</p>}
          </div>
        </section>
      ))}
    </div>
  );
}
