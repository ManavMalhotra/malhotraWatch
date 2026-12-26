import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCart, ShareButton, WhatsAppButton } from "@/components/buttons";
import { Gallery } from "@/components/gallery";
import { ChatIcon, RightIcon, ShareIcon, VideoIcon } from "@/components/icons";
import { RealSize } from "@/components/real-size";
import { Terms } from "@/components/shop-info";
import { Price, Proof, Title, WatchGrid } from "@/components/watch-card";
import { getSettings, getWatch, loadShop } from "@/lib/data";
import { specLines } from "@/lib/specs";
import { isSample, rupees, siteUrl, summarise, videoMessage, wasPrice, watchMessage } from "@/lib/pricing";

export const revalidate = 3600;
// Watch pages are made on first visit and then kept, so there is nothing to list at build time.
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [watch, settings] = await Promise.all([getWatch((await params).slug), getSettings()]);
  if (!watch) return { title: "Watch not found" };
  const title = `${watch.brand} ${watch.name}`;
  const description = watch.description.slice(0, 155) || `${title}, ${rupees(watch.price)}.`;
  return {
    title, description, alternates: { canonical: `/watch/${watch.slug}` },
    ...(isSample(watch.slug) && { robots: { index: false } }),
    // The "-p" copy is made for WhatsApp and iMessage previews: large enough to look sharp, small enough to be used.
    openGraph: {
      title: `${title}, ${rupees(watch.price)}`, description, type: "website", locale: "en_IN", url: `/watch/${watch.slug}`, siteName: settings.shopName,
      images: watch.images.length ? [`/img/${watch.images[0]}-p`] : ["/share.jpg"],
    },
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
  const specs = specLines(watch.specs);
  if (watch.reference) specs.unshift(["Model number", watch.reference]);

  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: title, sku: watch.reference || String(watch.id),
    brand: { "@type": "Brand", name: watch.brand }, description: watch.description || undefined,
    image: watch.images.map((id) => `${siteUrl()}/img/${id}`),
    offers: {
      "@type": "Offer", priceCurrency: "INR", price: watch.price, url, itemCondition: "https://schema.org/NewCondition",
      availability: `https://schema.org/${sold ? "SoldOut" : watch.status === "on_order" ? "BackOrder" : "InStock"}`,
    },
  };

  // When this one is gone, what else there is comes before its details.
  const more = similar.length > 0 && (
    <section className="section is-wide">
      <div className="section-head">
        <h2>Similar watches</h2>
        {moreOfBrand
          ? <Link href={`/watches?brand=${encodeURIComponent(watch.brand)}`}>All {watch.brand}</Link>
          : <Link href="/watches">All watches</Link>}
      </div>
      <WatchGrid watches={similar.map(summarise)} />
    </section>
  );

  return (
    <>
      <script type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <article className="product">
        <Gallery images={watch.images} kinds={watch.kinds} frame={watch.frame} video={watch.video} title={title} />
        <div className="product-text">
          <h1><Title brand={watch.brand} name={watch.name} /></h1>
          {sold && <p className="sold-line">Sold</p>}
          <Price price={watch.price} was={sold ? null : wasPrice(watch)} full />
          {watch.promoTitle && !sold && <p className="muted">Offer price: {watch.promoTitle}.</p>}
          {!sold && <Proof watch={watch} />}
          {/* On a phone this is the bar at the bottom. It comes right after the price for a screen reader too. */}
          <div className={sold ? "buy" : "buy buy-bar"}>
            <WhatsAppButton number={s.whatsapp} message={message} counts={String(watch.id)}>
              {!sold && <strong aria-hidden="true">{rupees(watch.price)}<small>{watch.status === "in_shop" ? "In the shop" : watch.orderDays ? `On order, ${watch.orderDays} days` : "On order"}</small></strong>}<span><ChatIcon />{sold ? "Sold. Ask for another" : "Ask on WhatsApp"}</span>
            </WhatsAppButton>
          </div>
          <p className="note">Only a message. You pay nothing here. {s.replyNote || `Shop hours: ${s.hours}.`}</p>
          <ul className="rows acts">
            {/* Only a watch that is here can be shown on video. */}
            {watch.status === "in_shop" && (
              <li>
                <WhatsAppButton className="" number={s.whatsapp} counts={String(watch.id)} message={videoMessage(s.shopName, watch, url)}>
                  <VideoIcon /><span>See it on a live video<small>The watch, box, bill and warranty card</small></span><RightIcon />
                </WhatsAppButton>
              </li>
            )}
            <li><ShareButton className="" title={`Yeh watch kaisi lagi? ${title}, ${rupees(watch.price)}`} url={url}><ShareIcon /><span>Ask your family</span><RightIcon /></ShareButton></li>
            {!sold && <li><AddToCart id={watch.id} row /></li>}
          </ul>
          {watch.description && <p className="prose">{watch.description}</p>}
        </div>
        {sold ? more : <RealSize mm={Number.parseFloat(specs.find(([k]) => k === "Dial size")?.[1] ?? "")} image={watch.images[0]} frame={watch.frame} />}
        <section className="details">
          <h2>Details</h2>
          <dl>
            {specs.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <Terms settings={s} />
        </section>
      </article>
      {!sold && more}
    </>
  );
}
