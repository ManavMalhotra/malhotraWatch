import Link from "next/link";
import { AddToCart, AnyModel, WhatsAppButton } from "@/components/buttons";
import { CollectionList } from "@/components/collection-list";
import { ChatIcon } from "@/components/icons";
import { Terms } from "@/components/shop-info";
import { Facts, NoPhoto, Price, Title, WatchGrid } from "@/components/watch-card";
import { loadShop, shopPhotos } from "@/lib/data";
import { formatDate, siteUrl, summarise, wasPrice, watchMessage } from "@/lib/pricing";

export default async function Home() {
  const { settings: s, visible, livePromos, shownCollections } = await loadShop();
  const forSale = visible.filter((w) => w.status !== "sold");
  // The first screen shows one real watch: a featured one with a photo if there is one.
  const lead = forSale.find((w) => w.featured && w.images.length) ?? forSale.find((w) => w.images.length) ?? forSale[0];
  const rest = forSale.filter((w) => w !== lead).slice(0, 8);
  const filled = shownCollections.filter((c) => c.total > 0).slice(0, 5);
  const [shopFront] = shopPhotos(s);

  return (
    <>
      <section className="lead">
        <div className="lead-intro">
          <h1>{s.heroTitle}</h1>
          {lead && <p>{s.heroText}</p>}
        </div>
        {lead && (
          <article className="lead-watch">
            <Link href={`/watch/${lead.slug}`} className="lead-photo" aria-label={`${lead.brand} ${lead.name}`}>
              {lead.images[0]
                ? <img src={`/img/${lead.images[0]}`} alt="" fetchPriority="high" />
                : <NoPhoto />}
            </Link>
            <div className="lead-info">
              <h2><Link href={`/watch/${lead.slug}`}><Title brand={lead.brand} name={lead.name} /></Link></h2>
              <Price price={lead.price} was={wasPrice(lead)} full />
              <Facts watch={lead} />
              <div className="actions">
                <WhatsAppButton number={s.whatsapp} counts={String(lead.id)}
                  message={watchMessage(s.shopName, lead, `${siteUrl()}/watch/${lead.slug}`)}>
                  <ChatIcon />Buy on WhatsApp
                </WhatsAppButton>
                <AddToCart id={lead.id} />
              </div>
            </div>
          </article>
        )}
        {!lead && <p className="empty">Our watches will be here soon. Until then, message us on WhatsApp and we will send you photos.</p>}
      </section>

      {livePromos.map((p) => (
        <section className={`offer${p.imageId ? " has-image" : ""}`} key={p.id}>
          {p.imageId && <img src={`/img/${p.imageId}`} alt="" loading="lazy" />}
          <div>
            <h2>{p.title}</h2>
            {p.body && <p>{p.body}</p>}
            <p className="muted">{p.percent > 0 && `${p.percent}% off. `}Ends {formatDate(p.endsOn)}.</p>
            <Link className="button button-quiet" href={p.collectionSlug ? `/collections/${p.collectionSlug}` : "/watches"}>
              See the offer
            </Link>
          </div>
        </section>
      ))}

      {rest.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>More watches</h2><Link href="/watches">All watches</Link></div>
          <WatchGrid watches={rest.map(summarise)} />
        </section>
      )}

      <section className="section after">
        <AnyModel number={s.whatsapp} shopName={s.shopName} />
      </section>

      {filled.length > 0 && (
        <section className="section after">
          <div className="section-head"><h2>Collections</h2><Link href="/collections">All collections</Link></div>
          <CollectionList collections={filled} />
        </section>
      )}

      <section className="section before-paying">
        <h2>Before you pay</h2>
        <Terms settings={s}>
          <div>
            <dt>See it first</dt>
            <dd>If the watch is in the shop, come and see it, or ask for a live video of it with the bill and warranty card.</dd>
          </div>
        </Terms>
      </section>

      <section className={`visit-band${shopFront ? " has-photo" : ""}`}>
        {shopFront && <img src={`/img/${shopFront}`} alt={`Our shop, ${s.shopName}`} loading="lazy" />}
        <div>
          <h2>Come and try it on.</h2>
          <address>{s.address}<br />{s.hours}</address>
          <Link className="button button-light" href="/visit">Plan your visit</Link>
        </div>
      </section>
    </>
  );
}
