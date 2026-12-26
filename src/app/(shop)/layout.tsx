import { RefCapture } from "@/components/buttons";
import { Logo } from "@/components/logo";
import { ShopFooter } from "@/components/shop-info";
import { SiteHeader } from "@/components/site-header";
import { loadShop } from "@/lib/data";

export const revalidate = 3600;

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const { settings: s, shownCollections } = await loadShop();
  const links: [string, string][] = [["/watches", "Watches"], ["/visit", "Visit us"]];
  if (shownCollections.some((c) => c.total > 0)) links.splice(1, 0, ["/collections", "Collections"]);
  return (
    <div className="site">
      <RefCapture />
      <a className="skip" href="#main">Skip to content</a>
      {s.notice && <p className="notice">{s.notice}</p>}
      <SiteHeader logo={<Logo name={s.shopName} />} links={links} number={s.whatsapp} shopName={s.shopName} />
      <main id="main">{children}</main>
      <ShopFooter settings={s} />
    </div>
  );
}
