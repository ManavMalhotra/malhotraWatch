import Link from "next/link";
import { shopPhotos } from "@/lib/data";
import type { Settings } from "@/lib/types";

/** Who is selling: a real place, with its photo, address and hours. */
export function ShopCard({ settings: s }: { settings: Settings }) {
  const [photo] = shopPhotos(s);
  return (
    <section className={`shop-card${photo ? " has-photo" : ""}`}>
      {photo && <img src={`/img/${photo}-s`} alt={`Our shop, ${s.shopName}`} loading="lazy" />}
      <div>
        <h2>You are buying from</h2>
        <address><b>{s.shopName}</b><br />{s.address}<br />{s.hours}</address>
        <Link href="/visit">How to reach us</Link>
      </div>
    </section>
  );
}

/** What a stranger asks before paying. A blank answer says "ask us" and never guesses. */
export function Terms({ settings: s, children }: { settings: Settings; children?: React.ReactNode }) {
  return (
    <dl className="terms">
      {children}
      <div><dt>Payment</dt><dd>{s.payment || "You pay nothing on this website. Ask us on WhatsApp how to pay."}</dd></div>
      {s.delivery && <div><dt>Delivery</dt><dd>{s.delivery}</dd></div>}
      <div><dt>Returns</dt><dd>{s.returns || "Ask us about returns on WhatsApp before you pay."}</dd></div>
    </dl>
  );
}
