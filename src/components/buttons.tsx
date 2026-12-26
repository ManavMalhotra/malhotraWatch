"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MAX_ITEMS, whatsappLink, withRef } from "@/lib/pricing";
import { buzz, carryPhotos, handOver, shareOrCopy, type HandOver } from "@/lib/motion";
import { DateWindow } from "./date-window";
import { cartNow, getRef, rememberRef, setCart, track, useCart } from "./cart-store";
import { CartIcon, ChatIcon, CheckIcon, RightIcon } from "./icons";

/** Remembers which Reel or ad brought this visit. */
export function RefCapture() {
  useEffect(rememberRef, []);
  useEffect(() => carryPhotos(), []);
  return null;
}

export function CartLink({ label }: { label?: boolean }) {
  const count = useCart()?.length ?? 0;
  return (
    <Link href="/cart" className="cart-link" aria-current={usePathname() === "/cart" ? "page" : undefined} aria-label={count ? `Cart, ${count} ${count === 1 ? "watch" : "watches"}` : "Cart"}>
      <CartIcon />{label && "Cart"}{count > 0 && <span className="cart-count"><DateWindow n={count} /></span>}
    </Link>
  );
}

/** `row` draws it as a line in a list of actions instead of a button. */
export function AddToCart({ id, row }: { id: number; row?: boolean }) {
  const cart = useCart();
  // True only right after his own tap, so the tick is drawn once and never on a page that just opened.
  const [added, setAdded] = useState(false);
  const className = row ? "" : "button button-quiet";
  const inside = (icon: React.ReactNode, text: string) => (row ? <>{icon}<span className={added ? "fresh" : undefined}>{text}</span><RightIcon /></> : <>{added && icon}<span className={added ? "fresh" : undefined}>{text}</span></>);
  if (cart?.includes(id))
    return <Link href="/cart" className={className}>{inside(added ? <Tick /> : <CheckIcon />, row ? (added ? "Added. View your cart" : "In your cart. View it") : "View cart")}</Link>;
  if (cart && cart.length >= MAX_ITEMS) return <Link href="/cart" className={className}>{inside(<CartIcon />, row ? "Cart is full. View it" : "Cart is full")}</Link>;
  return (
    <button type="button" className={className} onClick={() => { setAdded(true); setCart([...cartNow(), id]); track("add", String(id)); buzz(); }}>
      {inside(<CartIcon />, "Add to cart")}
    </button>
  );
}

const Tick = () => <svg className="tick" viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M4.5 12.5l5 5 10-11" /></svg>;

type WhatsAppProps = {
  number: string;
  message: string;
  /** What to count when tapped: a watch number, "cart" or "help". */
  counts?: string;
  className?: string;
  children: React.ReactNode;
};

/** Lets the link open WhatsApp by itself. If this page is still in front after a moment, other ways to reach the shop appear. */
export function WhatsAppButton({ number, message, counts, className = "button", children }: WhatsAppProps) {
  const [state, setState] = useState<HandOver>("idle");
  const [copied, setCopied] = useState(false);
  const stop = useRef<() => void>(undefined);
  useEffect(() => () => stop.current?.(), []);
  const open = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const ref = getRef();
    if (ref) event.currentTarget.href = whatsappLink(number, withRef(message, ref));
    if (counts) track("wa", counts);
    stop.current?.();
    stop.current = handOver(setState);
  };
  return (
    <>
      <a className={className} href={whatsappLink(number, message)} rel="noopener" onClick={open}>
        {state === "opening" && className ? <span className="fresh" role="status">Opening WhatsApp…</span> : children}
      </a>
      {state === "stuck" && (
        <div className="toast" role="status">
          <span>Did WhatsApp not open?</span>
          <a href={whatsappLink(number, message)} rel="noopener">Try again</a>
          <button type="button" onClick={() => navigator.clipboard?.writeText(`+${number}`).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy number"}</button>
          <a href={`tel:+${number}`}>Call</a>
          <button type="button" onClick={() => setState("idle")}>Close</button>
        </div>
      )}
    </>
  );
}

/** Help from the bar at the bottom of every page, for someone who has not chosen a watch yet. */
export function HelpButton({ number, shopName }: { number: string; shopName: string }) {
  return (
    <WhatsAppButton className="" number={number} counts="help" message={`Hi ${shopName}, I need help choosing a watch.`}>
      <ChatIcon />Ask us
    </WhatsAppButton>
  );
}

export function ShareButton({ title, url, className = "button button-quiet", children }:
  { title: string; url: string; className?: string; children: React.ReactNode }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const result = await shareOrCopy(title, url);
    // Instagram's browser may allow neither, so open WhatsApp's contact list instead.
    if (result === "failed") location.href = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
    if (result !== "copied") return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }
  return <button type="button" className={className} onClick={share}>{copied ? <span className="fresh" role="status">Link copied. Paste it in a chat.</span> : children}</button>;
}

export function AnyModel({ number, shopName }: { number: string; shopName: string }) {
  return (
    <form
      className="any-model"
      onSubmit={(event) => {
        event.preventDefault();
        const wanted = String(new FormData(event.currentTarget).get("model") ?? "").trim();
        if (!wanted) return;
        track("wanted", wanted);
        location.href = whatsappLink(number, withRef(
          `Hi ${shopName}, I am looking for: ${wanted}\n\nCan you check the price and whether you can get it?`, getRef()));
      }}
    >
      <h2>Want another watch, or a gift?</h2>
      <div>
        <label htmlFor="model">Tell us the model, or who it is for and your budget. We check what we can get.</label>
        <div className="any-model-row">
          <input id="model" name="model" required maxLength={80} placeholder="Gift for father, around ₹15,000" autoComplete="off" />
          <button className="button">Ask on WhatsApp</button>
        </div>
      </div>
    </form>
  );
}
