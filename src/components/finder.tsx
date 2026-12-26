import Link from "next/link";
import { BUDGETS, rupees } from "@/lib/pricing";
import type { Watch } from "@/lib/types";

/** Ways into the list for someone who knows a budget or a brand but not a model. */
export function Finder({ watches }: { watches: Watch[] }) {
  const brands = [...new Set(watches.map((w) => w.brand))].map((b) => [b, watches.filter((w) => w.brand === b).length] as const)
    .sort((a, b) => a[0].localeCompare(b[0]));
  // A budget that holds nothing, or everything, helps nobody.
  const budgets = BUDGETS.map((b) => [b, watches.filter((w) => w.price <= b).length] as const)
    .filter(([, n], i, all) => n > 0 && n < watches.length && n !== all[i - 1]?.[1]);
  const people = ([["men", "For men"], ["women", "For women"]] as const)
    .map(([key, label]) => [key, label, watches.filter((w) => w.gender === key || w.gender === "unisex").length] as const)
    .filter(([, , n]) => n > 0 && n < watches.length);
  if (brands.length < 2 && budgets.length + people.length < 2) return null;
  return (
    <section className="section finder">
      <h2>Find yours</h2>
      {budgets.length + people.length > 0 && (
        <ul className="index is-small">
          {budgets.map(([b, n]) => <li key={b}><Link href={`/watches?max=${b}`}>Up to {rupees(b)}<span>{n}</span></Link></li>)}
          {people.map(([key, label, n]) => <li key={key}><Link href={`/watches?for=${key}`}>{label}<span>{n}</span></Link></li>)}
        </ul>
      )}
      {brands.length > 1 && (
        <ul className="index">
          {brands.map(([b, n]) => <li key={b}><Link href={`/watches?brand=${encodeURIComponent(b)}`}>{b}<span>{n}</span></Link></li>)}
        </ul>
      )}
    </section>
  );
}
