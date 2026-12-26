import Link from "next/link";
import { restoreWatch, undoSale } from "@/app/admin/actions";
import { ActionButton, FilterForm } from "@/components/admin-bits";
import { ClearDraft } from "@/components/done";
import { PlusIcon } from "@/components/icons";
import { WatchTable, type TableRow } from "@/components/watch-table";
import { requireAdmin } from "@/lib/auth";
import { loadShop } from "@/lib/data";
import { query } from "@/lib/db";
import { availability, rupees } from "@/lib/pricing";
import { getSale } from "@/lib/sales";
import { daysAgo } from "@/lib/stats";
import type { Watch, WatchStatus } from "@/lib/types";

const TABS = [["", "All"], ["in_shop", "In the shop"], ["on_order", "On order"], ["sold", "Sold"], ["hidden", "Hidden"], ["bin", "Bin"]] as const;
const TONE: Record<WatchStatus, string> = { in_shop: "available", on_order: "order", sold: "sold", hidden: "hidden" };
const DONE: Record<string, string> = {
  show: "on sale now", hide: "hidden", feature: "on the home page", unfeature: "off the home page", bin: "moved to the Bin",
  restore: "back from the Bin", erase: "deleted for good", price: "with a new price", collect: "added to the collection",
};
const SORTS: Record<string, (a: Watch, b: Watch, taps: Map<string, number>) => number> = {
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
  asked: (a, b, taps) => (taps.get(String(b.id)) ?? 0) - (taps.get(String(a.id)) ?? 0),
  name: (a, b) => `${a.brand} ${a.name}`.localeCompare(`${b.brand} ${b.name}`),
};

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function AdminWatches({ searchParams }: Props) {
  await requireAdmin();
  const sp = await searchParams;
  const view = { status: String(sp.status ?? ""), q: String(sp.q ?? "").trim(), brand: String(sp.brand ?? ""), sort: String(sp.sort ?? ""), show: String(sp.show ?? "") };
  const inBin = view.status === "bin";
  const [{ watches, collections }, tapRows, binRows, sale] = await Promise.all([
    loadShop(),
    query<{ key: string; n: number }>("select key, sum(n)::int as n from stats where kind = 'wa' and day >= $1 group by key", [daysAgo(29)]),
    query(`select id, slug, brand, name, reference, price, mrp, (select image_id from watch_images where watch_id = w.id order by position limit 1) as image,
      greatest(0, 30 - extract(day from now() - deleted_at)::int) as days from watches w where deleted_at is not null order by deleted_at desc`),
    /^\d+$/.test(sp.sold ?? "") ? getSale(Number(sp.sold)) : undefined,
  ]);
  const taps = new Map(tapRows.map((r) => [r.key, r.n]));
  const matches = (text: string) => view.q.toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));

  const list = watches.filter((w) => (!view.status || w.status === view.status)
    && (!view.brand || w.brand === view.brand)
    && (view.show !== "nophoto" || (!w.images.length && (w.status === "in_shop" || w.status === "on_order")))
    && (view.show !== "loss" || (w.cost !== null && w.price <= w.cost && (w.status === "in_shop" || w.status === "on_order")))
    && matches(`${w.brand} ${w.name} ${w.reference}`));
  if (Object.hasOwn(SORTS, view.sort)) list.sort((a, b) => SORTS[view.sort](a, b, taps));

  const rows: TableRow[] = inBin
    ? binRows.filter((r) => matches(`${r.brand} ${r.name} ${r.reference}`)).map((r) => ({
        id: r.id, slug: r.slug, title: `${r.brand} ${r.name}`, reference: r.reference, price: r.price, today: r.price, mrp: r.mrp, pieces: 0,
        status: "bin", label: `Deleted for good in ${r.days} days`, tone: "hidden", featured: false, image: r.image, taps: 0, warn: "",
      }))
    : list.map((w) => ({
        id: w.id, slug: w.slug, title: `${w.brand} ${w.name}`, reference: w.reference, price: w.basePrice, today: w.price, mrp: w.mrp, pieces: w.pieces,
        status: w.status, label: w.status === "hidden" ? "Hidden" : availability(w.status, w.orderDays), tone: TONE[w.status],
        featured: w.featured, image: w.images[0] ?? null, taps: taps.get(String(w.id)) ?? 0,
        warn: !w.images.length ? "No photo" : w.cost !== null && w.price <= w.cost && w.status !== "sold" ? "At or below what you paid" : "",
      }));

  const total = (key: string) => (key === "bin" ? binRows.length : key ? watches.filter((w) => w.status === key).length : watches.length);
  const keep = (change: Partial<typeof view>) => {
    const p = new URLSearchParams(Object.entries({ ...view, ...change }).filter(([, v]) => v));
    return p.size ? `/admin/watches?${p}` : "/admin/watches";
  };
  /** What he was looking at, so that every action brings him back to it. */
  const back = new URLSearchParams(Object.entries(view).filter(([, v]) => v)).toString();
  const narrowed = Boolean(view.q || view.brand || view.show);
  const saved = watches.find((w) => String(w.id) === sp.saved);
  const n = Number(sp.n) || 0;
  const missed = (Number(sp.of) || n) - n;

  return (
    <>
      <div className="admin-head">
        <h1>Watches</h1>
        <Link className="button" href="/admin/watches/new"><PlusIcon />Add watch</Link>
      </div>

      <ClearDraft id={sp.draft} />
      {saved && (
        <div className="form-ok" role="status">
          <p>Saved. {saved.brand} {saved.name} is {saved.status === "hidden" ? "hidden, so buyers cannot see it" : "on the website"}.</p>
          <p className="form-links">
            {saved.status !== "hidden" && <Link href={`/watch/${saved.slug}`} target="_blank">See it</Link>}
            <Link href={`/admin/watches/new?like=${saved.id}`}>Add another like this</Link>
          </p>
        </div>
      )}
      {sale && (
        <div className="form-ok" role="status">
          <p>Sold: {sale.title} for {rupees(sale.price)}.</p>
          <div className="form-links">
            <Link href={`/admin/sales/${sale.id}`}>Change the price or add a note</Link>
            <ActionButton className="link" action={undoSale.bind(null, sale.id, back)}>Undo</ActionButton>
          </div>
        </div>
      )}
      {sp.undone && <p className="form-ok" role="status">The sale is taken back. The piece is in the shop again.</p>}
      {/^\d+$/.test(sp.binned ?? "") && (
        <div className="form-ok" role="status">
          <p>Moved to the Bin. Buyers cannot see it. It stays there for 30 days.</p>
          <div className="form-links"><ActionButton className="link" action={restoreWatch.bind(null, Number(sp.binned))}>Undo</ActionButton></div>
        </div>
      )}
      {sp.did && Object.hasOwn(DONE, sp.did) && (
        <p className={n ? "form-ok" : "form-note"} role="status">
          {n} {n === 1 ? "watch" : "watches"} {DONE[sp.did]}.
          {missed > 0 && sp.did === "show" && ` ${missed} left out: write the warranty and tick the bill box first.`}
          {missed > 0 && sp.did === "collect" && ` ${missed} already there.`}
        </p>
      )}
      {sp.bad && <p className="form-error" role="alert">{sp.bad === "price" ? "Write a whole number from -50 to 50, but not 0." : "Choose a collection first."} Nothing was changed.</p>}

      <nav className="views" aria-label="Which watches">
        {TABS.map(([key, label]) => (
          <Link key={key} href={keep({ status: key, show: "" })} aria-current={view.status === key ? "page" : undefined}>{label} <span>{total(key)}</span></Link>
        ))}
      </nav>

      <FilterForm>
        {view.status && <input type="hidden" name="status" value={view.status} />}
        <input type="search" name="q" defaultValue={view.q} placeholder="Brand, name or model number" aria-label="Find a watch" enterKeyHint="search" />
        {!inBin && (
          <>
            <select name="brand" defaultValue={view.brand} aria-label="Brand">
              <option value="">All brands</option>
              {[...new Set(watches.map((w) => w.brand))].sort().map((b) => <option key={b}>{b}</option>)}
            </select>
            <select name="sort" defaultValue={view.sort} aria-label="Sort by">
              <option value="">Newest first</option><option value="asked">Most asked for</option><option value="low">Lowest price</option>
              <option value="high">Highest price</option><option value="name">Name, A to Z</option>
            </select>
          </>
        )}
        <button className="button button-quiet">Find</button>
      </FilterForm>
      {narrowed && (
        <p className="count">
          {rows.length} found{view.show === "nophoto" ? ", without a photo" : view.show === "loss" ? ", at or below what you paid" : ""}
          <Link href={keep({ q: "", brand: "", show: "" })}>Show all</Link>
        </p>
      )}

      {rows.length
        ? <WatchTable rows={rows} collections={collections.map((c) => ({ id: c.id, title: c.title }))} bin={inBin} back={back} />
        : <p className="empty">{narrowed ? "No watch matches that." : inBin ? "The Bin is empty. Watches you delete wait here for 30 days."
            : view.status ? "No watches here right now." : "No watches yet. Tap “Add watch” to put up the first one."}</p>}
      {!inBin && rows.length > 0 && <p className="list-end"><a href="/api/admin/export?what=watches" download>Download the list for Excel</a></p>}
    </>
  );
}
