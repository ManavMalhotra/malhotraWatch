import { readHours } from "@/lib/hours";
import { siteUrl } from "@/lib/pricing";
import type { Settings } from "@/lib/types";
import { shopPhotos } from "@/lib/data";
import { mapLink } from "./shop-info";

/** Facts written for machines: Google, Bing and AI assistants read them. Only what the page itself says. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
}

export const shopId = () => `${siteUrl()}/#shop`;

const time = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/** The shop as a place people can visit. */
export function shopLd(s: Settings) {
  const hours = readHours(s.hours);
  const pin = s.address.match(/\b\d{6}\b/)?.[0];
  const photos = shopPhotos(s).map((id) => `${siteUrl()}/img/${id}`);
  return {
    "@type": "JewelryStore", "@id": shopId(), name: s.shopName, url: siteUrl(),
    description: `Watch shop in Bhajanpura, Delhi. ${s.heroText}`,
    telephone: `+${s.whatsapp.replace(/\D/g, "")}`,
    address: {
      "@type": "PostalAddress", streetAddress: s.address.replace(/,?\s*Delhi\s*\d{6}\s*$/, ""),
      addressLocality: "Delhi", addressRegion: "Delhi", postalCode: pin, addressCountry: "IN",
    },
    hasMap: mapLink(s), currenciesAccepted: "INR",
    image: photos.length ? photos : [`${siteUrl()}/share.jpg`],
    openingHoursSpecification: hours ? {
      "@type": "OpeningHoursSpecification", opens: time(hours.from), closes: time(hours.to),
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    } : undefined,
    sameAs: s.instagram ? [s.instagram] : undefined,
  };
}
