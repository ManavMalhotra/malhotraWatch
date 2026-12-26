import Link from "next/link";
import { PlusIcon } from "@/components/icons";
import { FreshOnReturn, Tasks } from "@/components/tasks";
import { requireAdmin } from "@/lib/auth";
import { weeklyBackup } from "@/lib/backup";
import { recentCarts } from "@/lib/carts";
import { loadShop, missingAnswers } from "@/lib/data";
import { formatDate, rupees, today } from "@/lib/pricing";
import { salesIn, shiftMonth, thisMonth, totals } from "@/lib/sales";
import { compare, daysAgo, topSince } from "@/lib/stats";

const many = (n: number, one: string, more: string) => `${n} ${n === 1 ? one : more}`;

export default async function AdminHome() {
  await requireAdmin();
  await weeklyBackup().catch(console.error);
  const month = thisMonth();
  const [{ watches, settings, livePromos }, counts, sold, soldBefore, carts, top] = await Promise.all([
    loadShop(), compare(daysAgo(29), daysAgo(59)), salesIn(month), salesIn(shiftMonth(month, -1)), recentCarts("", "new"), topSince("wa", daysAgo(29)),
  ]);
  const open = watches.filter((w) => w.status === "in_shop" || w.status === "on_order");
  const noPhoto = open.filter((w) => !w.images.length).length;
  const loss = open.filter((w) => w.cost !== null && w.price <= w.cost);
  const ending = livePromos.filter((p) => p.endsOn <= daysAgo(-3));
  const missing = missingAnswers(settings);

  // Only things he can act on, each with the page where he does it.
  const tasks: [href: string, text: string][] = [
    ...(carts.length ? [["/admin/carts", `Reply to ${many(carts.length, "new enquiry", "new enquiries")}`] as [string, string]] : []),
    ...(loss.length ? [["/admin/watches?show=loss", `${many(loss.length, "watch sells", "watches sell")} at or below what you paid`] as [string, string]] : []),
    ...(noPhoto ? [["/admin/watches?show=nophoto", `Add photos to ${many(noPhoto, "watch", "watches")}`] as [string, string]] : []),
    ...(!open.length ? [["/admin/watches/new", "Put up the first watch"] as [string, string]] : []),
    ...(missing.length ? [["/admin/shop", `Tell buyers about ${new Intl.ListFormat("en-IN").format(missing)}`] as [string, string]] : []),
    ...ending.map((p) => [`/admin/offers/${p.id}`, `${p.title} ends ${p.endsOn === today() ? "today" : formatDate(p.endsOn)}`] as [string, string]),
  ];

  const kind = (k: string) => counts.find((c) => c.kind === k) ?? { now: 0, old: 0 };
  const now = totals(sold);
  const old = totals(soldBefore);
  const names = new Map(watches.map((w) => [String(w.id), w]));
  const wanted = top.flatMap((t) => { const w = names.get(t.key); return w ? [{ w, n: t.n }] : []; }).slice(0, 5);

  return (
    <>
      <div className="admin-head">
        <h1>Home</h1>
        <Link className="button" href="/admin/watches/new"><PlusIcon />Add watch</Link>
      </div>

      <section className="panel">
        <h2>To do</h2>
        <Tasks tasks={tasks} />
        <FreshOnReturn />
      </section>

      <div className="columns">
        <section className="panel">
          <h2>How it is going</h2>
          <table className="figures">
            <thead><tr><th scope="col"><span className="sr-only">What</span></th><th scope="col">Now</th><th scope="col">Before</th></tr></thead>
            <tbody>
              <tr><th scope="row"><Link href="/admin/sales">Watches sold this month</Link></th><td>{now.count}</td><td>{old.count}</td></tr>
              <tr><th scope="row">Sales this month</th><td>{rupees(now.money)}</td><td>{rupees(old.money)}</td></tr>
              <tr><th scope="row"><Link href="/admin/interest">WhatsApp taps, 30 days</Link></th><td>{kind("wa").now}</td><td>{kind("wa").old}</td></tr>
              <tr><th scope="row">Added to cart, 30 days</th><td>{kind("add").now}</td><td>{kind("add").old}</td></tr>
              <tr><th scope="row">Visits from your links, 30 days</th><td>{kind("ref").now}</td><td>{kind("ref").old}</td></tr>
            </tbody>
          </table>
          <p className="hint">“Before” is last month, or the 30 days before these.</p>
        </section>

        <section className="panel">
          <h2>Most asked for</h2>
          {wanted.length ? (
            <ol className="mini-rows">
              {wanted.map(({ w, n }) => (
                <li key={w.id}><Link href={`/admin/watches/${w.id}`}>
                  <span className="mini-photo">{w.images[0] && <img src={`/img/${w.images[0]}-s`} alt="" />}</span>
                  <span>{w.brand} {w.name}</span><span className="muted">{many(n, "tap", "taps")}</span>
                </Link></li>
              ))}
            </ol>
          ) : <p className="muted">When buyers tap WhatsApp on a watch, the favourites show here.</p>}
        </section>
      </div>
    </>
  );
}
