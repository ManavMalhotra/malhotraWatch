import type { Metadata } from "next";
import Link from "next/link";
import { AddToCart, AnyModel, WhatsAppButton } from "@/components/buttons";
import { CollectionList } from "@/components/collection-list";
import { Finder } from "@/components/finder";
import { ChatIcon, RightIcon, TagIcon } from "@/components/icons";
import { JsonLd, shopId, shopLd } from "@/components/json-ld";
import { NoPhoto } from "@/components/no-photo";
import { Opening } from "@/components/opening";
import { Photo } from "@/components/photo";
import { ShopDay } from "@/components/shop-day";
import { Terms } from "@/components/shop-info";
import { Price, Title, WatchGrid } from "@/components/watch-card";
import { loadShop } from "@/lib/data";
import { formatDate, siteUrl, summarise, wasPrice, watchMessage } from "@/lib/pricing";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const { settings: s, visible, livePromos, shownCollections } = await loadShop();
  const forSale = visible.filter((w) => w.status !== "sold");
  // The first screen shows one real watch: a featured one with a photo if there is one.
  const lead = forSale.find((w) => w.featured && w.images.length) ?? forSale.find((w) => w.images.length) ?? forSale[0];
  const rest = forSale.filter((w) => w !== lead);
  // Five to a block keeps every row full: one large tile and four small ones.
  const shown = rest.slice(0, rest.length >= 10 ? 10 : rest.length >= 5 ? 5 : rest.length);
  const here = shown.every((w) => w.status === "in_shop");
  const filled = shownCollections.filter((c) => c.total > 0).slice(0, 5);

  return (
    <>
      <JsonLd data={{ "@graph": [{ "@type": "WebSite", name: s.shopName, url: siteUrl(), inLanguage: "en-IN", publisher: { "@id": shopId() } }, shopLd(s)] }} />
      {lead ? (
        <section className="lead">
          <ShopDay hours={s.hours} place="Bhajanpura, Delhi" />
          <Link href={`/watch/${lead.slug}`} className="lead-photo" aria-label={`${lead.brand} ${lead.name}`}>
            {lead.images[0] ? <Photo id={lead.images[0]} frame={lead.frame} large first /> : <NoPhoto />}
            <Opening />
          </Link>
          <div className="lead-text">
            <h2><Link href={`/watch/${lead.slug}`}><Title brand={lead.brand} name={lead.name} /></Link></h2>
            <Price price={lead.price} was={wasPrice(lead)} full />
            <div className="pair-buttons">
              <WhatsAppButton number={s.whatsapp} counts={String(lead.id)}
                message={watchMessage(s.shopName, lead, `${siteUrl()}/watch/${lead.slug}`)}>
                <ChatIcon />Ask on WhatsApp
              </WhatsAppButton>
              <AddToCart id={lead.id} />
            </div>
            {livePromos.length > 0 && (
              <ul className="rows">
                {livePromos.slice(0, 2).map((p) => (
                  <li key={p.id}>
                    <Link href={p.collectionSlug ? `/collections/${p.collectionSlug}` : "/watches"}>
                      <TagIcon /><span>{p.title}{p.percent > 0 && `, ${p.percent}% off`}<small>Ends {formatDate(p.endsOn)}</small></span><RightIcon />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ) : null}

      <section className="say">
        <h1>{s.heroTitle}</h1>
        <p>{lead ? s.heroText : "Our watches will be here soon. Until then, message us on WhatsApp and we will send you photos."}</p>
      </section>

      {shown.length > 0 && (
        <section className="section is-wide">
          <div className="section-head"><h2>{here ? "In the shop now" : "More watches"}</h2><Link href="/watches">All {forSale.length}</Link></div>
          <WatchGrid watches={shown.map(summarise)} lead={shown.length % 5 === 0} />
        </section>
      )}

      <Finder watches={forSale} />

      <section className="section"><AnyModel number={s.whatsapp} shopName={s.shopName} /></section>

      {filled.length > 0 && (
        <section className="section is-wide">
          <div className="section-head"><h2>Collections</h2><Link href="/collections">All collections</Link></div>
          <CollectionList collections={filled} />
        </section>
      )}

      <section className="section split">
        <h2>Before you pay</h2>
        <Terms settings={s}>
          <div>
            <dt>See it first</dt>
            <dd>If the watch is in the shop, come and see it, or ask for a live video of it with the bill and warranty card.</dd>
          </div>
        </Terms>
      </section>
    </>
  );
}
