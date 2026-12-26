import Link from "next/link";
import { shopPhotos } from "@/lib/data";
import { whatsappLink } from "@/lib/pricing";
import type { Settings } from "@/lib/types";
import { ChatIcon, PhoneIcon, PinIcon, ReceiptIcon, RightIcon } from "./icons";
import { HindiName } from "./logo";
import { ShopDay } from "./shop-day";

export const mapLink = (s: Settings) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.shopName} ${s.address}`)}`;

/** Indian numbers are written with a 0 in front. A phone abroad, or an iPhone, wants +91. */
export const callLink = (phone: string) => {
  const digits = phone.replace(/\D/g, "").replace(/^(0|91(?=\d{10}$))/, "");
  return `tel:${digits.length === 10 ? `+91${digits}` : phone.replace(/\s/g, "")}`;
};

/** The shop itself closes every page: who is selling, where, and whether it is open. */
export function ShopFooter({ settings: s }: { settings: Settings }) {
  const [photo] = shopPhotos(s);
  return (
    <footer className={`shop${photo ? " has-photo" : ""}`}>
      {photo && <img className="shop-photo" src={`/img/${photo}`} alt={`Our shop, ${s.shopName}`} loading="lazy" />}
      <div className="shop-text">
        <HindiName />
        <h2>Come and try it on.</h2>
        <address>{s.address}</address>
        <ShopDay hours={s.hours} />
        <ul className="rows">
          <li><a href={mapLink(s)} target="_blank" rel="noopener"><PinIcon /><span>Directions</span><RightIcon /></a></li>
          <li><a href={callLink(s.phone)}><PhoneIcon /><span>Call {s.phone}</span><RightIcon /></a></li>
          <li><a href={whatsappLink(s.whatsapp, `Hi ${s.shopName}, I have a question.`)} rel="noopener"><ChatIcon /><span>WhatsApp</span><RightIcon /></a></li>
          <li><Link href="/visit#policies"><ReceiptIcon /><span>Payment, delivery, returns, complaints</span><RightIcon /></Link></li>
        </ul>
        {s.instagram && <p><a href={s.instagram} target="_blank" rel="noopener">Instagram</a></p>}
        <p className="fine">We count what gets added or messaged, without knowing who you are.</p>
      </div>
    </footer>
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
