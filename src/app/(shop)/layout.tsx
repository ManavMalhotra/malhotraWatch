import Link from "next/link";
import { CartLink, HeaderChat, RefCapture } from "@/components/buttons";
import { loadShop } from "@/lib/data";
import { formatDate, siteUrl } from "@/lib/pricing";

export const revalidate = 3600;

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const { settings: s, livePromos, shownCollections } = await loadShop();
  const promo = livePromos[0];
  return (
    <>
      <RefCapture />
      <a className="skip" href="#main">Skip to content</a>
      {promo && (
        <Link className="promo-bar" href={promo.collectionSlug ? `/collections/${promo.collectionSlug}` : "/watches"}>
          {promo.title}{promo.percent > 0 && `, ${promo.percent}% off`}. Until {formatDate(promo.endsOn)}
        </Link>
      )}
      <header className="site-header">
        <Link href="/" className="logo">{s.shopName}</Link>
        <nav aria-label="Main">
          <Link href="/watches">Watches</Link>
          {shownCollections.some((c) => c.total > 0) && <Link href="/collections">Collections</Link>}
          <Link href="/visit">Visit us</Link>
          <CartLink />
        </nav>
        <HeaderChat number={s.whatsapp} shopName={s.shopName} site={siteUrl()} />
      </header>
      <main id="main">{children}</main>
      <footer className="site-footer">
        <div>
          <p className="logo">{s.shopName}</p>
          <p lang="hi">मल्होत्रा वॉच शॉप</p>
        </div>
        <address>
          {s.address}<br />
          <a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a><br />
          {s.hours}
        </address>
        <ul>
          <li><Link href="/watches">All watches</Link></li>
          <li><Link href="/visit#policies">Payment, delivery, returns, complaints</Link></li>
          {s.instagram && <li><a href={s.instagram} target="_blank" rel="noopener">Instagram</a></li>}
          <li className="muted">We count what gets added or messaged, without knowing who you are.</li>
        </ul>
      </footer>
    </>
  );
}
