import type { Metadata } from "next";
import { ChatIcon, PhoneIcon, PinIcon, RightIcon } from "@/components/icons";
import { JsonLd, shopLd } from "@/components/json-ld";
import { ShopDay } from "@/components/shop-day";
import { callLink, mapLink, Terms } from "@/components/shop-info";
import { getSettings, shopPhotos } from "@/lib/data";
import { whatsappLink } from "@/lib/pricing";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: "Visit us: address, hours and directions", alternates: { canonical: "/visit" },
    description: `${s.shopName}, ${s.address}. Open ${s.hours}. Call or WhatsApp ${s.phone}.`,
  };
}

export default async function Visit() {
  const s = await getSettings();
  const photos = shopPhotos(s);
  return (
    <div className="page visit">
      <JsonLd data={shopLd(s)} />
      <h1>Visit us</h1>
      {photos.length > 1 && (
        <ul className="shop-photos">
          {photos.slice(1).map((id, i) => <li key={id}><img src={`/img/${id}-s`} alt={`Our shop, photo ${i + 2} of ${photos.length}`} loading="lazy" /></li>)}
        </ul>
      )}
      <address>{s.address}</address>
      <ShopDay hours={s.hours} />
      {s.replyNote && <p>{s.replyNote}</p>}
      <ul className="rows">
        <li><a href={mapLink(s)} target="_blank" rel="noopener"><PinIcon /><span>Open in Google Maps</span><RightIcon /></a></li>
        <li><a href={`https://maps.apple.com/?q=${encodeURIComponent(`${s.shopName}, ${s.address}`)}`} target="_blank" rel="noopener"><PinIcon /><span>Open in Apple Maps</span><RightIcon /></a></li>
        <li><a href={callLink(s.phone)}><PhoneIcon /><span>Call {s.phone}</span><RightIcon /></a></li>
        <li><a rel="noopener" href={whatsappLink(s.whatsapp, `Hi ${s.shopName}, I want to visit the shop.`)}><ChatIcon /><span>Tell us you are coming<small>We keep the watch ready for you to try</small></span><RightIcon /></a></li>
      </ul>
      {s.about && <><h2>About the shop</h2><p className="prose">{s.about}</p></>}
      <div id="policies">
        <h2>Payment, delivery and returns</h2><Terms settings={s} />
        <h2>Complaints</h2><p className="prose">{s.grievance || `Call or message us on ${s.phone}.`}</p>
        <h2>Your privacy</h2>
        <p className="prose">
          We never ask for your name to browse or use the cart. Your cart stays on your phone. When you send or share it,
          we keep the list of watches for 90 days, and its link works for 30. We count which watches get added or
          messaged, and searches that find nothing, without knowing who you are.
        </p>
      </div>
    </div>
  );
}
