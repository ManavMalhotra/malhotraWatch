import Link from "next/link";
import { Done } from "@/components/done";
import { PlusIcon, StarIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { weeklyBackup } from "@/lib/backup";
import { loadShop, missingAnswers } from "@/lib/data";
import { availability, rupees } from "@/lib/pricing";
import type { WatchStatus } from "@/lib/types";
import { setWatchFlag } from "../actions";

const TONE: Record<WatchStatus, string> = { in_shop: "available", on_order: "available", sold: "sold", hidden: "hidden" };

type Props = { searchParams: Promise<{ q?: string; saved?: string; deleted?: string }> };

export default async function AdminWatches({ searchParams }: Props) {
  await requireAdmin();
  await weeklyBackup().catch(console.error);
  const { q: typed, saved, deleted } = await searchParams;
  const q = String(typed ?? "").trim().toLowerCase();
  const { watches: all, settings } = await loadShop();
  const missing = missingAnswers(settings);
  const done = all.find((w) => String(w.id) === saved);
  const watches = q ? all.filter((w) => `${w.brand} ${w.name} ${w.reference}`.toLowerCase().includes(q)) : all;
  return (
    <>
      <div className="admin-head">
        <h1>Watches</h1>
        <Link className="button" href="/admin/watches/new"><PlusIcon />Add watch</Link>
      </div>
      <Done deleted={deleted} />
      {done && (
        <div className="form-ok" role="status">
          <p>Saved. {done.brand} {done.name} is {done.status === "hidden" ? "hidden, so buyers cannot see it" : "on the website"}.</p>
          <p className="form-links">
            {done.status !== "hidden" && <Link href={`/watch/${done.slug}`} target="_blank">See it</Link>}
            <Link href={`/admin/watches/new?like=${done.id}`}>Add another like this</Link>
          </p>
        </div>
      )}
      {missing.length > 0 && (
        <p className="form-note">
          Buyers look for these and cannot find them yet: {new Intl.ListFormat("en-IN").format(missing)}.{" "}
          <Link href="/admin/shop">Add them</Link>
        </p>
      )}
      <form className="admin-search"><input type="search" name="q" defaultValue={q} placeholder="Find a watch" aria-label="Find a watch" /><button className="button button-quiet">Find</button></form>
      {!watches.length && <p className="empty">{q ? "No watch matches that." : "No watches yet. Tap “Add watch” to put up the first one."}</p>}
      <ul className="rows">
        {watches.map((w) => (
          <li key={w.id}>
            <Link className="row-main" href={`/admin/watches/${w.id}`}>
              <span className="row-photo">{w.images[0] && <img src={`/img/${w.images[0]}-s`} alt="" loading="lazy" />}</span>
              <span>
                <b>{w.brand} {w.name}</b>
                <span className="muted">{rupees(w.price)}{w.price < w.basePrice && ` (offer, normally ${rupees(w.basePrice)})`}</span>
                <span className={`status status-${TONE[w.status]}`}>{w.status === "hidden" ? "Hidden" : availability(w.status, w.orderDays)}</span>
              </span>
            </Link>
            <div className="row-actions">
              <form action={setWatchFlag.bind(null, w.id, w.featured ? "unfeature" : "feature")}>
                <button className={w.featured ? "on" : ""} aria-pressed={w.featured}><StarIcon filled={w.featured} />Featured</button>
              </form>
              {w.status !== "in_shop" && <form action={setWatchFlag.bind(null, w.id, "in_shop")}><button>In the shop</button></form>}
              {w.status !== "sold" && <form action={setWatchFlag.bind(null, w.id, "sold")}><button>Mark sold</button></form>}
              {w.status !== "hidden" && <form action={setWatchFlag.bind(null, w.id, "hidden")}><button>Hide</button></form>}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
