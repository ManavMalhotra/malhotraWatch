import Link from "next/link";
import { LeftIcon, RightIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { formatDate, rupees } from "@/lib/pricing";
import { isMonth, salesIn, shiftMonth, thisMonth, totals } from "@/lib/sales";

const monthName = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export default async function Sales({ searchParams }: { searchParams: Promise<{ month?: string; saved?: string; undone?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const month = isMonth(sp.month) ? sp.month : thisMonth();
  const sales = await salesIn(month);
  const t = totals(sales);
  return (
    <>
      <h1>Sales</h1>
      {sp.saved && <p className="form-ok" role="status">Saved.</p>}
      {sp.undone && <p className="form-ok" role="status">The sale is taken back.</p>}
      <nav className="months" aria-label="Month">
        <Link href={`/admin/sales?month=${shiftMonth(month, -1)}`} aria-label="Month before"><LeftIcon /></Link>
        <h2>{monthName(month)}</h2>
        {month < thisMonth() ? <Link href={`/admin/sales?month=${shiftMonth(month, 1)}`} aria-label="Month after"><RightIcon /></Link> : <span />}
      </nav>
      {sales.length > 0 && (
        <p className="sales-sum">
          <b>{t.count} {t.count === 1 ? "watch" : "watches"}, {rupees(t.money)}.</b>{" "}
          {t.profit !== null && <span className="muted">
            {t.profit >= 0 ? `${rupees(t.profit)} over` : `${rupees(-t.profit)} under`} what you paid{t.known < t.count && `, counted for ${t.known} of ${t.count}`}.
          </span>}
        </p>
      )}
      {!sales.length && <p className="empty">No sales written down for this month. Tap “Sold one” on a watch each time you sell it, in the shop or online.</p>}
      <ul className="rows">
        {sales.map((s) => (
          <li key={s.id}><Link className="sale" href={`/admin/sales/${s.id}`}>
            <span><b>{s.title}</b><span className="muted">{formatDate(s.sold_on)}{s.source !== "shop" && `, ${s.source}`}{s.note && `. ${s.note}`}</span></span>
            <b>{rupees(s.price)}</b>
          </Link></li>
        ))}
      </ul>
      <p className="list-end"><a href="/api/admin/export?what=sales" download>Download all sales for Excel</a></p>
    </>
  );
}
