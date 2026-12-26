import Link from "next/link";
import { sellOne } from "@/app/admin/actions";
import { ActionButton } from "@/components/admin-bits";
import { CopyReply } from "@/components/copy-reply";
import { EnquiryForm } from "@/components/enquiry-form";
import { FreshOnReturn } from "@/components/tasks";
import { requireAdmin } from "@/lib/auth";
import { CART_STATUS, type CartStatus } from "@/lib/cart-status";
import { recentCarts } from "@/lib/carts";
import { loadShop } from "@/lib/data";
import { rupees } from "@/lib/pricing";
import type { CartItem, Watch } from "@/lib/types";

/** Only what the website knows is true today: price, stock and warranty. */
function reply(items: CartItem[], now: Map<number, Watch>) {
  const lines = items.map((i) => {
    const w = now.get(i.id);
    const name = `${i.brand} ${i.name}`;
    if (w?.status === "in_shop") return `${name}: available hai, ${rupees(w.price)}.${w.warranty ? ` Warranty: ${w.warranty}.` : ""}`;
    if (w?.status === "on_order") return `${name}: ${rupees(w.price)}, order par ${w.orderDays ?? ""} din mein aa jaayegi.`;
    return `${name}: abhi bik gayi. Dealer se check karke bataate hain.`;
  });
  const here = items.some((i) => now.get(i.id)?.status === "in_shop");
  return ["Namaste ji.", ...lines, here ? "Live video bhej dein, ya aap shop aakar dekhenge?" : ""].filter(Boolean).join("\n");
}

export default async function Enquiries({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const status = Object.hasOwn(CART_STATUS, sp.status ?? "") ? (sp.status as CartStatus) : undefined;
  const [carts, { watches }] = await Promise.all([recentCarts(q, status), loadShop()]);
  const now = new Map(watches.map((w) => [w.id, w]));
  return (
    <>
      <h1>Enquiries</h1>
      <FreshOnReturn />
      <p className="hint">Carts that buyers sent you on WhatsApp. The code is at the end of the link in their message.</p>
      <nav className="views" aria-label="Which enquiries">
        <Link href="/admin/carts" aria-current={!status && !q ? "page" : undefined}>All</Link>
        {Object.entries(CART_STATUS).map(([key, label]) => (
          <Link key={key} href={`/admin/carts?status=${key}`} aria-current={status === key ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      <form className="list-filters"><input type="search" name="q" defaultValue={q} placeholder="Code from the link" aria-label="Code from the link" autoCapitalize="characters" /><button className="button button-quiet">Find</button></form>
      {!carts.length && <p className="empty">{q ? "No cart has that code." : status ? "Nothing here right now." : "No carts yet. They appear when a buyer taps “Send on WhatsApp”."}</p>}
      <ul className="enquiries">
        {carts.map((c) => (
          <li key={c.code}>
            <p className="enquiry-top"><b>{c.code}</b><span className={`status status-${c.status}`}>{CART_STATUS[c.status]}</span>
              <span className="muted">{c.at}{c.ref && `, from ${c.ref}`}{!c.sent && ", shared but not sent"}</span></p>
            <ul className="mini-rows">
              {c.items.map((i) => {
                const w = now.get(i.id);
                const open = w?.status === "in_shop" || w?.status === "on_order";
                return (
                  <li key={i.id}>
                    <span className="mini-photo">{w?.images[0] && <img src={`/img/${w.images[0]}-s`} alt="" loading="lazy" />}</span>
                    <span>{w ? <Link href={`/admin/watches/${w.id}`}>{i.brand} {i.name}</Link> : `${i.brand} ${i.name}`}
                      <span className="muted">{rupees(i.price)}{i.reference && `, ${i.reference}`}{!open && ", no longer for sale"}</span></span>
                    {open && <ActionButton action={sellOne.bind(null, i.id, c.code)}>Sold this</ActionButton>}
                  </li>
                );
              })}
            </ul>
            <CopyReply text={reply(c.items, now)} />
            <EnquiryForm code={c.code} status={c.status} note={c.note} />
          </li>
        ))}
      </ul>
    </>
  );
}
