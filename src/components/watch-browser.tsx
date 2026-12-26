"use client";

import { useEffect, useRef, useState } from "react";
import { BUDGETS, rupees, whatsappLink, withRef } from "@/lib/pricing";
import type { WatchSummary } from "@/lib/types";
import { getRef, track } from "./cart-store";
import { useBackCloses } from "@/lib/back-closes";
import { refreshed } from "@/lib/motion";
import { DateWindow } from "./date-window";
import { CloseIcon } from "./icons";
import { WatchGrid } from "./watch-card";

const FIELDS = ["q", "brand", "for", "max", "now", "sort"] as const;
type Filters = Record<(typeof FIELDS)[number], string>;
const NONE: Filters = { q: "", brand: "", for: "", max: "", now: "", sort: "" };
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
    if (touched.current) write();
  }, [f]);
  const write = () => {
    const params = new URLSearchParams(location.search);
    for (const k of FIELDS) f[k] ? params.set(k, f[k]) : params.delete(k);
    history.replaceState(history.state, "", params.size ? `?${params}` : location.pathname);
  };

  // "nj015081e" finds "NJ0150-81E", and every word typed has to appear.
  const find = (by: Filters) => {
    const words = by.q.split(/\s+/).map(plain).filter(Boolean);
    return watches.filter((w) => {
      const text = plain(`${w.brand} ${w.name} ${w.reference}`);
      return words.every((word) => text.includes(word))
        && (!by.brand || w.brand === by.brand)
        && (!by.for || w.gender === by.for || w.gender === "unisex")
        && (!by.max || w.price <= Number(by.max))
        && (!by.now || w.status === "in_shop");
    });
  };
  const shown = find(f);
  /** How many watches a choice would show, so nobody picks an empty one. */
  const left = (change: Partial<Filters>) => find({ ...f, ...change }).length;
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

  // The choices open over the list, so a tap beside them puts them away.
  const box = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!open) return;
    let soon = 0;
    // Closing can move the page a little, so the tap finishes first. A link leads away by itself.
    const away = (e: PointerEvent) => {
      const at = e.target as Element;
      if (!box.current?.contains(at) && !at.closest("a")) soon = window.setTimeout(() => setOpen(false), 60);
    };
    document.addEventListener("pointerup", away);
    return () => { clearTimeout(soon); document.removeEventListener("pointerup", away); };
  }, [open]);

  useBackCloses(open, () => setOpen(false), () => {
    if (!chose.current) return;
    chose.current = false;
    write();
    // Safari puts the page back where it was before the choice.
    setTimeout(toTop, 60);
  });

  // After a choice the list marks once that it is new, and starts from its top. Never while typing.
  const list = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLParagraphElement>(null);
  const chose = useRef(false);
  const toTop = () => { if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView(); };
  useEffect(() => {
    if (!touched.current || !list.current) return;
    refreshed(list.current);
    chose.current = open;
    toTop();
  }, [f.brand, f.for, f.max, f.now, f.sort]);

  const set = (key: keyof Filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    touched.current = true;
    setFilters((old) => ({ ...old, [key]: e.target.value }));
  };
  const brands = [...new Set(watches.map((w) => w.brand))].sort();
  // Everything that is switched on, each with its own way off.
  const chips = ([
    ["q", f.q.trim() && `“${f.q.trim()}”`], ["brand", f.brand], ["for", f.for && `For ${f.for}`],
    ["max", f.max && `Up to ${rupees(Number(f.max))}`], ["now", f.now && "In the shop now"],
  ] as [keyof Filters, string][]).filter(([, label]) => label);
  const chosen = chips.filter(([k]) => k !== "q").length;
  const change = (next: Filters) => { touched.current = true; setFilters(next); };
  // What the shop reads when nothing matched: everything the buyer asked for, not only the typed words.
  const wish = [f.q.trim(), f.brand, f.for && `for ${f.for}`, f.max && `up to ${rupees(Number(f.max))}`]
    .filter(Boolean).join(", ");

  return (
    <>
      <form ref={box} className="filters" role="search" onSubmit={(e) => {
        e.preventDefault();
        // The search key on a phone's keyboard puts the keyboard away.
        (document.activeElement as HTMLElement | null)?.blur();
      }}>
        <label className="filter-search"><span>Search</span>
          <input type="search" value={f.q} onChange={set("q")} placeholder="Brand or model number" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false} />
        </label>
        <button type="button" className="button button-quiet filter-toggle" aria-expanded={open} aria-controls="filter-choices"
          onClick={() => setOpen(!open)}>
          Filter{chosen > 0 && ` (${chosen})`}
        </button>
        <div className={`filter-choices${open ? " is-open" : ""}`} id="filter-choices">
          <label>Brand
            <select value={f.brand} onChange={set("brand")}>
              <option value="">All brands</option>
              {brands.map((b) => <option key={b} value={b}>{b} ({left({ brand: b })})</option>)}
            </select>
          </label>
          <label>For
            <select value={f.for} onChange={set("for")}>
              <option value="">Everyone</option><option value="men">Men ({left({ for: "men" })})</option><option value="women">Women ({left({ for: "women" })})</option>
            </select>
          </label>
          <label>Budget, up to
            <select value={f.max} onChange={set("max")}>
              <option value="">Any price</option>
              {BUDGETS.map((b) => <option key={b} value={b}>{rupees(b)} ({left({ max: String(b) })})</option>)}
            </select>
          </label>
          <label className="check"><input type="checkbox" checked={Boolean(f.now)} onChange={(e) => change({ ...f, now: e.target.checked ? "1" : "" })} />In the shop now</label>
          <button type="button" className="button filter-done" onClick={() => setOpen(false)}>Show {shown.length} {shown.length === 1 ? "watch" : "watches"}</button>
        </div>
        <label className="filter-sort"><span>Sort by</span>
          <select value={f.sort} onChange={set("sort")}>
            <option value="">Newest first</option><option value="low">Lowest price</option><option value="high">Highest price</option>
          </select>
        </label>
      </form>
      <p ref={top} className="count" role="status">
        <span><DateWindow n={shown.length} /> {shown.length === 1 ? "watch" : "watches"}</span>
        {chips.length > 1 && <button type="button" className="link" onClick={() => change({ ...NONE, sort: f.sort })}>Clear all</button>}
      </p>
      {chips.length > 0 && (
        <ul className="chips" aria-label="Filters that are on">
          {chips.map(([k, label]) => (
            <li key={k}><button type="button" onClick={() => change({ ...f, [k]: "" })}>{label}<CloseIcon /><span className="sr-only">, take off</span></button></li>
          ))}
        </ul>
      )}
      <div ref={list}>{shown.length > 0 ? <WatchGrid watches={shown} /> : (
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
      )}</div>
    </>
  );
}
