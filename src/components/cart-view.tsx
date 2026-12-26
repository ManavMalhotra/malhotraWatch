"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { availability, rupees } from "@/lib/pricing";
import type { WatchSummary } from "@/lib/types";
import { ShareButton } from "./buttons";
import { cartNow, getRef, setCart, useCart } from "./cart-store";
import { Photo } from "./photo";
import { Title } from "./watch-card";

async function save(ids: number[], share: boolean) {
  const response = await fetch("/api/cart", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, ref: getRef(), share }),
  });
  const result = (await response.json().catch(() => ({}))) as { url: string; whatsapp: string; error?: string };
  if (!response.ok) throw new Error(result.error ?? "Something went wrong. Message us on WhatsApp instead.");
  return result;
}

const putBack = <T,>(list: T[], at: number, item: T) => [...list.slice(0, at), item, ...list.slice(at)];

const reason = (error: unknown) => (error instanceof TypeError ? "No internet. Try again." : (error as Error).message);

/** "Send on WhatsApp" for a list, and a link to share it with family. */
export function ListActions({ ids }: { ids: number[] }) {
  const [busy, setBusy] = useState<"" | "send" | "share">("");
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [ready, setReady] = useState("");

  async function run(what: "send" | "share") {
    setBusy(what);
    setError("");
    try {
      const result = await save(ids, what === "share");
      if (what === "send") {
        // Moving this page to WhatsApp works where opening a new window is blocked.
        // An iPhone may refuse that after waiting for the internet, so the button also becomes a plain link.
        setReady(result.whatsapp);
        location.href = result.whatsapp;
        setBusy("");
        return;
      }
      setLink(result.url);
    } catch (e) {
      setError(reason(e));
    }
    setBusy("");
  }

  return (
    <div className="list-actions">
      <div className="actions">
        {ready ? <a className="button" href={ready} rel="noopener"><span className="fresh">Open WhatsApp</span></a> : (
          <button type="button" className="button" disabled={busy !== ""} onClick={() => run("send")}>
            {busy === "send" ? "Opening WhatsApp…" : "Send on WhatsApp"}
          </button>
        )}
        {!link && (
          <button type="button" className="button button-quiet" disabled={busy !== ""} onClick={() => run("share")}>
            {busy === "share" ? "Making the link…" : "Make a link to share"}
          </button>
        )}
      </div>
      {link && (
        <p className="share-link">
          <a href={link}>{link}</a>
          <ShareButton title="Inme se kaunsi achhi lagi?" url={link}>Share this link</ShareButton>
        </p>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
    </div>
  );
}

export function CartView() {
  const cart = useCart();
  const [items, setItems] = useState<WatchSummary[] | null>(null);
  const [error, setError] = useState("");
  const [gone, setGone] = useState(0);
  const [removed, setRemoved] = useState<{ watch: WatchSummary; at: number } | null>(null);
  const wanted = cart?.join(",");

  // Ask for today's price and stock every time the list changes.
  useEffect(() => {
    if (wanted === undefined) return;
    if (wanted === "") {
      setItems([]);
      return;
    }
    let current = true;
    fetch(`/api/cart?ids=${wanted}`)
      .then((r) => (r.ok ? (r.json() as Promise<{ items: WatchSummary[] }>) : Promise.reject(new Error("Could not load your cart. Try again."))))
      .then(({ items: found }) => {
        if (!current) return;
        setError("");
        setItems(found);
        // A watch the shop has removed cannot stay in the cart.
        const kept = cartNow().filter((id) => found.some((w) => w.id === id));
        const lost = wanted.split(",").length - found.length;
        if (lost > 0) {
          setGone(lost);
          setCart(kept);
        }
      })
      .catch((e) => current && setError(reason(e)));
    return () => {
      current = false;
    };
  }, [wanted]);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!cart || !items) return <p className="muted">Loading your cart…</p>;

  const shown = items.filter((w) => cart.includes(w.id));
  const open = shown.filter((w) => w.status !== "sold").map((w) => w.id);

  function remove(watch: WatchSummary) {
    setRemoved({ watch, at: shown.indexOf(watch) });
    setCart(cartNow().filter((id) => id !== watch.id));
  }

  function undo({ watch, at }: { watch: WatchSummary; at: number }) {
    setItems(putBack(shown, at, watch));
    setCart(putBack(cartNow(), at, watch.id));
    setRemoved(null);
  }

  const rows = shown.map((w) => (
    <li key={w.id}>
      <Link href={`/watch/${w.slug}`} className="cart-photo" tabIndex={-1} aria-hidden="true">
        {w.image && <Photo id={w.image} frame={w.frame} />}
      </Link>
      <div>
        <Link href={`/watch/${w.slug}`}><Title brand={w.brand} name={w.name} /></Link>
        <strong>{rupees(w.price)}</strong>
        <span className="muted">{w.status === "sold" ? "Sold. We can try to get another." : availability(w.status, w.orderDays)}</span>
      </div>
      <button type="button" className="link" onClick={() => remove(w)}>
        Remove<span className="sr-only"> {w.brand} {w.name}</span>
      </button>
    </li>
  ));
  // The undo sits where the watch was, right under the thumb.
  if (removed) rows.splice(removed.at, 0, (
    <li key="removed" className="cart-removed">
      <span className="muted">Removed {removed.watch.brand} {removed.watch.name}</span>
      <button type="button" className="link" autoFocus onClick={() => undo(removed)}>Undo</button>
    </li>
  ));

  return (
    <>
      {gone > 0 && <p className="muted" role="status">{gone === 1 ? "One watch is" : `${gone} watches are`} no longer listed and was removed.</p>}
      {rows.length > 0 && <ul className="cart-rows">{rows}</ul>}
      {shown.length === 0 && (
        <div className="empty">
          <p>Your cart is empty. Add the watches you want to compare.</p>
          <Link className="button" href="/watches">See the watches</Link>
        </div>
      )}
      {open.length > 0 && (
        <>
          <ListActions key={open.join(",")} ids={open} />
          <p className="note">We check price and stock again when you send. You pay nothing here.</p>
        </>
      )}
    </>
  );
}

/** On a shared list: copy its watches into this phone's cart. */
export function TakeList({ ids }: { ids: number[] }) {
  const cart = useCart();
  if (cart && ids.every((id) => cart.includes(id))) return <Link className="button button-quiet" href="/cart">In your cart. View it</Link>;
  return (
    <button type="button" className="button button-quiet" onClick={() => setCart([...cartNow(), ...ids])}>
      Put these in my cart
    </button>
  );
}
