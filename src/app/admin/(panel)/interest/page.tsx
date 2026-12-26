import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { loadShop } from "@/lib/data";
import { daysAgo, topSince } from "@/lib/stats";

function List({ title, rows, empty }: { title: string; rows: { key: string; n: number }[]; empty: string }) {
  return (
    <section className="interest">
      <h2>{title}</h2>
      {rows.length
        ? <ol>{rows.map((r) => <li key={r.key}><span>{r.key}</span><b>{r.n}</b></li>)}</ol>
        : <p className="muted">{empty}</p>}
    </section>
  );
}

export default async function Interest({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  await requireAdmin();
  const asked = Number((await searchParams).days);
  const days = [7, 30, 90].includes(asked) ? asked : 30;
  const since = daysAgo(days - 1);
  const [{ watches }, wa, add, wanted, miss, ref] = await Promise.all([
    loadShop(), topSince("wa", since), topSince("add", since), topSince("wanted", since), topSince("miss", since), topSince("ref", since),
  ]);
  const names: Record<string, string> = { cart: "A cart was sent", help: "WhatsApp button at the top" };
  for (const w of watches) names[w.id] = `${w.brand} ${w.name}`;
  // Watches that were deleted since then share one line at the end.
  const named = (rows: { key: string; n: number }[]) => {
    const gone = rows.filter((r) => !names[r.key]).reduce((sum, r) => sum + r.n, 0);
    const kept = rows.filter((r) => names[r.key]).map((r) => ({ ...r, key: names[r.key] }));
    return gone ? [...kept, { key: "Watches you have deleted", n: gone }] : kept;
  };
  return (
    <>
      <h1>What people want</h1>
      <p className="hint">Counts only, never names. A tap on WhatsApp does not mean a message was sent.</p>
      <nav className="views" aria-label="How far back">
        {[7, 30, 90].map((d) => <Link key={d} href={`/admin/interest?days=${d}`} aria-current={d === days ? "page" : undefined}>{d} days</Link>)}
      </nav>
      <div className="columns">
      <List title="WhatsApp taps" rows={named(wa)} empty="No taps yet." />
      <List title="Added to cart" rows={named(add)} empty="Nothing added yet." />
      <List title="Asked for by name" rows={wanted} empty="No one has asked for a model yet." />
      <List title="Searched and not found" rows={miss} empty="Every search has found something." />
      <List title="Visits from your links" rows={ref} empty="No visits from a Reel or ad link yet." />
      </div>
    </>
  );
}
