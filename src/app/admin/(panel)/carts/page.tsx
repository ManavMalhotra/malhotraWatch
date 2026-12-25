import { requireAdmin } from "@/lib/auth";
import { recentCarts } from "@/lib/carts";
import { rupees } from "@/lib/pricing";

export default async function AdminCarts({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const q = String((await searchParams).q ?? "").trim();
  const carts = await recentCarts(q);
  return (
    <>
      <h1>Carts</h1>
      <p className="hint">Lists sent to you on WhatsApp. To find one, type the letters at the end of its link.</p>
      <form className="admin-search"><input type="search" name="q" defaultValue={q} placeholder="Code from the link" aria-label="Code from the link" autoCapitalize="characters" /><button className="button button-quiet">Find</button></form>
      {!carts.length && <p className="empty">{q ? "No cart has that code." : "No carts yet. They appear when a buyer taps “Send on WhatsApp”."}</p>}
      <ul className="rows">
        {carts.map((c) => (
          <li key={c.code}>
            <p><b>{c.code}</b> <span className="muted">{c.at}{c.ref && `, from ${c.ref}`}{!c.sent && ", shared but not sent"}</span></p>
            <ul>
              {c.items.map((i) => <li key={i.id}>{i.brand} {i.name}{i.reference && ` (${i.reference})`}, {rupees(i.price)}</li>)}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
