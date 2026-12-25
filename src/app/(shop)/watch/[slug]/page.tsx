import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart, ShareButton, WhatsAppButton } from "@/components/buttons";
import { Gallery } from "@/components/gallery";
import { ChatIcon, VideoIcon } from "@/components/icons";
import { ShopCard, Terms } from "@/components/shop-info";
import { Facts, Price, Title, WatchGrid } from "@/components/watch-card";
import { getWatch, loadShop } from "@/lib/data";
import { rupees, siteUrl, summarise, videoMessage, wasPrice, watchMessage } from "@/lib/pricing";

export const revalidate = 3600;
// Watch pages are made on first visit and then kept, so there is nothing to list at build time.
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const watch = await getWatch((await params).slug);
  if (!watch) return { title: "Watch not found" };
  const title = `${watch.brand} ${watch.name}`;
  const description = watch.description.slice(0, 155) || `${title}, ${rupees(watch.price)}.`;
  return {
    title, description, alternates: { canonical: `/watch/${watch.slug}` },
    // The small copy is what WhatsApp shows when the link is shared.
    openGraph: { title: `${title}, ${rupees(watch.price)}`, description, images: watch.images.slice(0, 1).map((id) => `/img/${id}-s`) },
  };
}

export default async function WatchPage({ params }: Props) {
  const { slug } = await params;
  const { settings: s, visible } = await loadShop();
  const watch = visible.find((w) => w.slug === slug);
  if (!watch) notFound();

  const sold = watch.status === "sold";
  const title = `${watch.brand} ${watch.name}`;
  const url = `${siteUrl()}/watch/${watch.slug}`;
  const message = sold
    ? `Hi ${s.shopName}, the ${title} is sold. Can you get another one?`
    : watchMessage(s.shopName, watch, url);
  const similar = visible
    .filter((w) => w.id !== watch.id && w.status !== "sold")
    .sort((a, b) => Number(b.brand === watch.brand) - Number(a.brand === watch.brand)
      || Math.abs(a.price - watch.price) - Math.abs(b.price - watch.price))
    .slice(0, 4);
  const moreOfBrand = visible.some((w) => w.id !== watch.id && w.brand === watch.brand);
  const specs = watch.specs.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
    const at = line.indexOf(":");
    return at > 0 ? [line.slice(0, at), line.slice(at + 1).trim()] : ["Also", line];
  });
  if (watch.reference) specs.unshift(["Model number", watch.reference]);
  const buy = <><ChatIcon />{sold ? "Sold. Ask for another" : "Buy on WhatsApp"}</>;

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: title, sku: watch.reference || String(watch.id),
    brand: { "@type": "Brand", name: watch.brand }, description: watch.description || undefined,
    image: watch.images.map((id) => `${siteUrl()}/img/${id}`),
    offers: {
      "@type": "Offer", priceCurrency: "INR", price: watch.price, url, itemCondition: "https://schema.org/NewCondition",
      availability: `https://schema.org/${sold ? "SoldOut" : watch.status === "on_order" ? "BackOrder" : "InStock"}`,
    },
  };

  return (
    <>
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="product">
        <Gallery images={watch.images} title={title} />
        <div className="product-info">
          <h1><Title brand={watch.brand} name={watch.name} /></h1>
          <Price price={watch.price} was={wasPrice(watch)} full />
          {watch.promoTitle && !sold && <p className="muted">Offer price: {watch.promoTitle}.</p>}
          <Facts watch={watch} />
          {/* A phone already has this button in the bar at the bottom. */}
          <div className={sold ? "buy" : "buy also-in-bar"}>
            <WhatsAppButton className="button button-buy" number={s.whatsapp} message={message} counts={String(watch.id)}>
              {buy}
            </WhatsAppButton>
          </div>
          <div className="actions">
            {/* Only a watch that is here can be shown on video. */}
            {watch.status === "in_shop" && (
              <WhatsAppButton className="button button-quiet ask-video" number={s.whatsapp} counts={String(watch.id)}
                message={videoMessage(s.shopName, watch, url)}>
                <VideoIcon />Ask for a live video
              </WhatsAppButton>
            )}
            {!sold && <AddToCart id={watch.id} />}
            <ShareButton title={`${title}, ${rupees(watch.price)}`} url={url}>Share with family</ShareButton>
          </div>
          <p className="note">
            Opens a chat with {s.shopName}. You pay nothing here. {s.replyNote || `Shop hours: ${s.hours}.`}
          </p>
          {watch.description && <p className="prose">{watch.description}</p>}
          {specs.length > 0 && (
            <dl>{specs.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          )}
        </div>
        <div className="product-shop">
          <ShopCard settings={s} />
          <h2>Payment, delivery and returns</h2>
          <Terms settings={s} />
        </div>
      </article>
      {!sold && (
        <div className="buy-bar">
          <strong>{rupees(watch.price)}</strong>
          <WhatsAppButton number={s.whatsapp} message={message} counts={String(watch.id)}>{buy}</WhatsAppButton>
        </div>
      )}
      {similar.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2>Similar watches</h2>
            {moreOfBrand
              ? <Link href={`/watches?brand=${encodeURIComponent(watch.brand)}`}>All {watch.brand}</Link>
              : <Link href="/watches">All watches</Link>}
          </div>
          <WatchGrid watches={similar.map(summarise)} />
        </section>
      )}
    </>
  );
}
