import type { Metadata } from "next";
import { WatchBrowser } from "@/components/watch-browser";
import { loadShop } from "@/lib/data";
import { isSample, summarise } from "@/lib/pricing";

export async function generateMetadata(): Promise<Metadata> {
  const { settings: s, visible } = await loadShop();
  const brands = [...new Set(visible.filter((w) => w.status !== "sold" && !isSample(w.slug)).map((w) => w.brand))].slice(0, 6);
  return {
    title: "New watches with prices, Delhi", alternates: { canonical: "/watches" },
    description: `${brands.length ? `${brands.join(", ")} and more.` : "New watches."} See prices and stock at ${s.shopName}, Bhajanpura, Delhi. Try them on in the shop or ask on WhatsApp.`,
  };
}

export default async function Watches() {
  const { settings: s, visible } = await loadShop();
  return (
    <div className="page is-wide">
      <h1>Watches</h1>
      {visible.length
        ? <WatchBrowser watches={visible.map(summarise)} number={s.whatsapp} shopName={s.shopName} />
        : <p className="empty">Our watches will be here soon. Until then, message us on WhatsApp and we will send you photos.</p>}
    </div>
  );
}
