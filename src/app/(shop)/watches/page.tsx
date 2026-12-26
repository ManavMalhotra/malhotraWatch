import type { Metadata } from "next";
import { WatchBrowser } from "@/components/watch-browser";
import { loadShop } from "@/lib/data";
import { summarise } from "@/lib/pricing";

export const metadata: Metadata = { title: "Watches" };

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
