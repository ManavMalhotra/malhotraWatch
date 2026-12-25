"use client";

import { useEffect, useRef, useState } from "react";
import { whatsappLink, withRef } from "@/lib/pricing";
import type { WatchSummary } from "@/lib/types";
import { getRef, track } from "./cart-store";
import { WatchGrid } from "./watch-card";

const FIELDS = ["q", "brand", "for", "max", "sort"] as const;
type Filters = Record<(typeof FIELDS)[number], string>;
const NONE: Filters = { q: "", brand: "", for: "", max: "", sort: "" };
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Searching happens on the phone, so it is instant and does not load a new page. */
export function WatchBrowser({ watches, number, shopName }: { watches: WatchSummary[]; number: string; shopName: string }) {
  const [f, setFilters] = useState<Filters>(NONE);
  // On a phone the choices stay folded, so watches are the first thing on the screen.
  const [open, setOpen] = useState(false);
  // The address is only rewritten after the buyer changes a filter.
  const touched = useRef(false);

  // A shared or bookmarked search starts where it left off.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setFilters(Object.fromEntries(FIELDS.map((k) => [k, params.get(k)?.slice(0, 60) ?? ""])) as Filters);
  }, []);

  useEffect(() => {
    if (!touched.current) return;
    const params = new URLSearchParams(location.search);
    for (const k of FIELDS) f[k] ? params.set(k, f[k]) : params.delete(k);
    history.replaceState(history.state, "", params.size ? `?${params}` : location.pathname);
  }, [f]);

  // "nj015081e" finds "NJ0150-81E", and every word typed has to appear.
  const words = f.q.split(/\s+/).map(plain).filter(Boolean);
  const shown = watches.filter((w) => {
    const text = plain(`${w.brand} ${w.name} ${w.reference}`);
    return words.every((word) => text.includes(word))
      && (!f.brand || w.brand === f.brand)
      && (!f.for || w.gender === f.for || w.gender === "unisex")
      && (!f.max || w.price <= Number(f.max));
  });
  if (f.sort)
    shown.sort((a, b) => Number(a.status === "sold") - Number(b.status === "sold")
      || (f.sort === "low" ? a.price - b.price : b.price - a.price));

  // A search that finds nothing tells the shop what people want.
  const missed = f.q.trim().length >= 3 && shown.length === 0 ? f.q.trim() : "";
  useEffect(() => {
    if (!missed) return;
    const timer = setTimeout(() => track("miss", missed), 1500);
    return () => clearTimeout(timer);
  }, [missed]);

  const set = (key: keyof Filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    touched.current = true;
    setFilters((old) => ({ ...old, [key]: e.target.value }));
  };
  const brands = [...new Set(watches.map((w) => w.brand))].sort();
  const filtered = FIELDS.some((k) => f[k]);
  const chosen = [f.brand, f.for, f.max, f.sort].filter(Boolean).length;
  // What the shop reads when nothing matched: everything the buyer asked for, not only the typed words.
  const wish = [f.q.trim(), f.brand, f.for && `for ${f.for}`, f.max && `up to ₹${Number(f.max).toLocaleString("en-IN")}`]
    .filter(Boolean).join(", ");

  return (
    <>
      <form className="filters" role="search" onSubmit={(e) => {
        e.preventDefault();
        // The search key on a phone's keyboard puts the keyboard away.
        (document.activeElement as HTMLElement | null)?.blur();
      }}>
        <label className="filter-search"><span>Search</span>
          <input type="search" value={f.q} onChange={set("q")} placeholder="Brand or model" enterKeyHint="search" />
        </label>
        <button type="button" className="button button-quiet filter-toggle" aria-expanded={open} aria-controls="filter-choices"
          onClick={() => setOpen(!open)}>
          Filter{chosen > 0 && ` (${chosen})`}
        </button>
        <div className={`filter-choices${open ? " is-open" : ""}`} id="filter-choices">
          <label>Brand
            <select value={f.brand} onChange={set("brand")}>
              <option value="">All brands</option>
              {brands.map((b) => <option key={b}>{b}</option>)}
            </select>
          </label>
          <label>For
            <select value={f.for} onChange={set("for")}>
              <option value="">Everyone</option><option value="men">Men</option><option value="women">Women</option>
            </select>
          </label>
          <label>Budget
            <select value={f.max} onChange={set("max")}>
              <option value="">Any price</option>
              <option value="5000">Up to ₹5,000</option><option value="10000">Up to ₹10,000</option>
              <option value="25000">Up to ₹25,000</option><option value="50000">Up to ₹50,000</option>
            </select>
          </label>
          <label>Sort by
            <select value={f.sort} onChange={set("sort")}>
              <option value="">Newest</option><option value="low">Lowest price</option><option value="high">Highest price</option>
            </select>
          </label>
        </div>
      </form>
      <p className="count" role="status">
        {shown.length} {shown.length === 1 ? "watch" : "watches"}
        {filtered && <button type="button" className="link" onClick={() => { touched.current = true; setFilters(NONE); }}>Clear filters</button>}
      </p>
      {shown.length > 0 ? <WatchGrid watches={shown} /> : (
        <div className="empty">
          <p>Nothing here matches. Tell us the model or budget and we will check if we can get it.</p>
          <a
            className="button"
            href={whatsappLink(number, `Hi ${shopName}, I am looking for a watch: ${wish}`)}
            onClick={(e) => {
              e.currentTarget.href = whatsappLink(number, withRef(`Hi ${shopName}, I am looking for a watch: ${wish}`, getRef()));
              track("wanted", wish);
            }}
          >
            Ask on WhatsApp
          </a>
        </div>
      )}
    </>
  );
}
