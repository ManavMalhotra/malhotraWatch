"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { bulkWatches, deleteWatch, type FormState, quickEdit, restoreWatch, sellOne, setWatchFlag } from "@/app/admin/actions";
import { rupees } from "@/lib/pricing";
import { ActionButton, Waiting } from "./admin-bits";
import { DotsIcon, StarIcon } from "./icons";

export type TableRow = {
  id: number; slug: string; title: string; reference: string; price: number; today: number; mrp: number | null; pieces: number;
  status: string; label: string; tone: string; featured: boolean; image: string | null; taps: number; warn: string;
};

type Props = { rows: TableRow[]; collections: { id: number; title: string }[]; bin: boolean; back: string };

/** The stock list: a table on a computer, cards on a phone, with one bar for changing many at once. */
export function WatchTable({ rows, collections, bin, back }: Props) {
  const [picked, setPicked] = useState<number[]>([]);
  const [editing, setEditing] = useState(0);
  // After a save the server sends new rows, and the ticks have done their work.
  useEffect(() => { setPicked([]); setEditing(0); }, [rows]);
  const all = picked.length === rows.length;
  const tick = (id: number) => setPicked((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));

  return (
    <div className="stock">
      <div className="stock-head">
        <label className="pick"><input type="checkbox" checked={all} onChange={() => setPicked(all ? [] : rows.map((r) => r.id))} /><span>Select all</span></label>
        <span>Watch</span><span>Price</span><span>Stock</span><span>Taps, 30 days</span><span />
      </div>
      <ul>
        {rows.map((r) => (
          <li key={r.id} className={`stock-row${picked.includes(r.id) ? " is-picked" : ""}`}>
            <label className="pick"><input type="checkbox" checked={picked.includes(r.id)} onChange={() => tick(r.id)} /><span className="sr-only">Select {r.title}</span></label>
            <Name row={r} bin={bin} />
            <p className="stock-price">
              <b>{rupees(r.today)}</b>
              {r.today < r.price && <span className="muted">Offer. Normally {rupees(r.price)}</span>}
            </p>
            <p className="stock-state">
              <span className={`status status-${r.tone}`}>{r.label}</span>
              {r.status === "in_shop" && <span className="muted">{r.pieces} {r.pieces === 1 ? "piece" : "pieces"}</span>}
            </p>
            <p className="stock-taps">{r.taps}<span> {r.taps === 1 ? "tap" : "taps"}</span></p>
            <div className="stock-actions">
              {bin ? <ActionButton action={restoreWatch.bind(null, r.id)}>Put back</ActionButton> : (
                <>
                  {(r.status === "in_shop" || r.status === "on_order") && <ActionButton action={sellOne.bind(null, r.id, null, back)}>Sold one</ActionButton>}
                  {r.status === "hidden" && <ActionButton action={setWatchFlag.bind(null, r.id, "in_shop")}>Put on sale</ActionButton>}
                  {r.status === "sold" && <ActionButton action={setWatchFlag.bind(null, r.id, "in_shop")}>Back in shop</ActionButton>}
                  <button type="button" aria-expanded={editing === r.id} onClick={() => setEditing(editing === r.id ? 0 : r.id)}>Quick edit</button>
                  <Menu row={r} />
                </>
              )}
            </div>
            {editing === r.id && <QuickEdit row={r} close={() => setEditing(0)} />}
          </li>
        ))}
      </ul>
      {picked.length > 0 && <BulkBar picked={picked} collections={collections} bin={bin} back={back} clear={() => setPicked([])} />}
    </div>
  );
}

function Name({ row: r, bin }: { row: TableRow; bin: boolean }) {
  const inside = (
    <>
      <span className="row-photo">{r.image && <img src={`/img/${r.image}-s`} alt="" loading="lazy" />}</span>
      <span>
        <b>{r.title}{r.featured && <span className="on-home"><StarIcon filled /><span className="sr-only">On the home page</span></span>}</b>
        {r.reference && <span className="muted">{r.reference}</span>}
        {r.warn && <span className="warn">{r.warn}</span>}
      </span>
    </>
  );
  return bin ? <div className="stock-name">{inside}</div> : <Link className="stock-name" href={`/admin/watches/${r.id}`}>{inside}</Link>;
}

function Menu({ row: r }: { row: TableRow }) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const outside = (e: PointerEvent) => { if (menu.current?.open && !menu.current.contains(e.target as Node)) menu.current.open = false; };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, []);
  return (
    // Safari does not focus a tapped button, so a lost focus only counts when something else gained it.
    <details className="menu" ref={menu} onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}
      onToggle={(e) => { if (e.currentTarget.open) e.currentTarget.lastElementChild?.scrollIntoView({ block: "nearest" }); }}
      onKeyDown={(e) => { if (e.key === "Escape") { e.currentTarget.open = false; e.currentTarget.querySelector("summary")?.focus(); } }}>
      <summary aria-label={`More for ${r.title}`}><DotsIcon /></summary>
      <div tabIndex={-1}>
        <Link href={`/admin/watches/${r.id}`}>Edit everything</Link>
        {r.status !== "hidden" && <Link href={`/watch/${r.slug}`} target="_blank">See it on the website</Link>}
        <Link href={`/admin/watches/new?like=${r.id}`}>Add another like this</Link>
        <ActionButton action={setWatchFlag.bind(null, r.id, r.featured ? "unfeature" : "feature")}>{r.featured ? "Take off the home page" : "Show on the home page"}</ActionButton>
        {r.status !== "hidden" && <ActionButton action={setWatchFlag.bind(null, r.id, "hidden")}>Hide from buyers</ActionButton>}
        <ActionButton action={deleteWatch.bind(null, r.id)} className="is-danger">Move to Bin</ActionButton>
      </div>
    </details>
  );
}

/** Opened near the bottom of a phone, a panel would sit under the bar. */
const show = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" });

function QuickEdit({ row: r, close }: { row: TableRow; close: () => void }) {
  const [state, run, pending] = useActionState<FormState, FormData>(quickEdit.bind(null, r.id), {});
  const number = { type: "number", inputMode: "numeric", min: 1, max: 10_000_000 } as const;
  return (
    <form className="quick-edit" action={run} ref={show}>
      <label>Price ₹<input {...number} name="price" required defaultValue={r.price} autoFocus /></label>
      <label>MRP ₹<input {...number} name="mrp" defaultValue={r.mrp ?? ""} /></label>
      <label>Pieces<input {...number} name="pieces" required min={0} max={999} defaultValue={r.pieces} /></label>
      <button className="button" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      <button type="button" className="button button-quiet" onClick={close}>Cancel</button>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
    </form>
  );
}

function BulkBar({ picked, collections, bin, back, clear }: { picked: number[]; collections: Props["collections"]; bin: boolean; back: string; clear: () => void }) {
  const [what, setWhat] = useState("");
  const n = `${picked.length} ${picked.length === 1 ? "watch" : "watches"}`;
  const ask: Record<string, string> = {
    price: `Change the price of ${n}? To take it back you would have to change it again.`,
    erase: `Delete ${n} for good? You cannot undo this.`,
  };
  return (
    <form className="bulk" action={bulkWatches} onSubmit={(e) => { if (ask[what] && !confirm(ask[what])) e.preventDefault(); }}>
      {picked.map((id) => <input key={id} type="hidden" name="ids" value={id} />)}
      <input type="hidden" name="back" value={back} />
      <p role="status"><b>{n}</b> <button type="button" className="link" onClick={clear}>Clear</button></p>
      <select name="do" required value={what} onChange={(e) => setWhat(e.target.value)} aria-label="What to do with them">
        <option value="">Choose what to do</option>
        {bin ? <><option value="restore">Put back</option><option value="erase">Delete for good</option></> : (
          <>
            <option value="price">Change price by %</option>
            <option value="show">Put on sale</option><option value="hide">Hide from buyers</option>
            <option value="feature">Show on the home page</option><option value="unfeature">Take off the home page</option>
            {collections.length > 0 && <option value="collect">Add to a collection</option>}
            <option value="bin">Move to Bin</option>
          </>
        )}
      </select>
      {what === "price" && <input name="percent" type="number" required min={-50} max={50} placeholder="-10" aria-label="Percent. -10 makes it cheaper, 10 makes it dearer" />}
      {what === "collect" && (
        <select name="collection" required aria-label="Which collection">
          {collections.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
      )}
      <Waiting className="button">Apply</Waiting>
    </form>
  );
}
