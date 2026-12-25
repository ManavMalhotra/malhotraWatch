import type { Metadata } from "next";
import Link from "next/link";
import { ListActions, TakeList } from "@/components/cart-view";
import { WatchGrid } from "@/components/watch-card";
import { openCart, pick } from "@/lib/carts";
import { loadShop } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "A list of watches", robots: { index: false } };

export default async function SharedList({ params }: { params: Promise<{ code: string }> }) {
  const cart = await openCart((await params).code.toUpperCase());
  const items = cart ? pick((await loadShop()).visible, cart.items.map((i) => i.id)) : [];
  if (!items.length) {
    return (
      <div className="section page">
        <h1>This list is no longer open</h1>
        <p>Lists stay for 30 days. The watches may also have been removed.</p>
        <Link className="button" href="/watches">See the watches</Link>
      </div>
    );
  }
  const open = items.filter((w) => w.status !== "sold").map((w) => w.id);
  return (
    <div className="section page">
      <h1>{items.length === 1 ? "A watch to look at" : "Which one would you pick?"}</h1>
      <p className="count">Today’s price and stock.</p>
      <WatchGrid watches={items} />
      {open.length > 0 && (
        <div className="list-foot">
          <ListActions ids={open} />
          <TakeList ids={open} />
        </div>
      )}
    </div>
  );
}
