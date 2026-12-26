import Link from "next/link";
import { Logo } from "@/components/logo";
import { Missing } from "@/components/missing";
import { getSettings } from "@/lib/data";

/** For addresses outside the shop's own pages, which have no header. */
export default async function NotFound() {
  const { shopName } = await getSettings();
  return (
    <div className="site">
      <header className="top"><div className="top-row"><Link href="/" className="top-logo" aria-label={`${shopName}, home`}><Logo name={shopName} /></Link></div></header>
      <main><Missing /></main>
    </div>
  );
}
