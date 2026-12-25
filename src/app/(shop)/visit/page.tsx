import type { Metadata } from "next";
import { ChatIcon } from "@/components/icons";
import { Terms } from "@/components/shop-info";
import { getSettings, shopPhotos } from "@/lib/data";
import { whatsappLink } from "@/lib/pricing";

export const metadata: Metadata = { title: "Visit us" };

export default async function Visit() {
  const s = await getSettings();
  const photos = shopPhotos(s);
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.shopName} ${s.address}`)}`;
  return (
    <div className="section page visit">
      <div className="visit-top">
        <div>
          <h1>Visit us</h1>
          <address>{s.address}</address>
          <p>{s.hours}</p>
          {s.replyNote && <p>{s.replyNote}</p>}
          <div className="actions">
            <a className="button" href={map} target="_blank" rel="noopener">Open in Google Maps</a>
            <a className="button button-quiet" href={`tel:${s.phone.replace(/\s/g, "")}`}>Call {s.phone}</a>
            <a className="button button-quiet" target="_blank" rel="noopener"
              href={whatsappLink(s.whatsapp, `Hi ${s.shopName}, I want to visit the shop.`)}><ChatIcon />WhatsApp</a>
          </div>
        </div>
        {photos.length > 0 && (
          <ul className="shop-photos">
            {photos.map((id, i) => (
              <li key={id}><img src={`/img/${i ? `${id}-s` : id}`} alt={`Our shop, photo ${i + 1} of ${photos.length}`} loading={i ? "lazy" : "eager"} /></li>
            ))}
          </ul>
        )}
      </div>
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
