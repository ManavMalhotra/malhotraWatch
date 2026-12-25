"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { MAX_ITEMS, whatsappLink, withRef } from "@/lib/pricing";
import { cartNow, getRef, rememberRef, setCart, track, useCart } from "./cart-store";
import { ChatIcon } from "./icons";

/** Remembers which Reel or ad brought this visit. */
export function RefCapture() {
  useEffect(rememberRef, []);
  return null;
}

export function CartLink() {
  const count = useCart()?.length ?? 0;
  return <Link href="/cart" className="cart-link">Cart{count > 0 && <b>{count}</b>}</Link>;
}

export function AddToCart({ id, className = "button button-quiet" }: { id: number; className?: string }) {
  const cart = useCart();
  if (cart?.includes(id)) return <Link href="/cart" className={className}>In your cart. View it</Link>;
  if (cart && cart.length >= MAX_ITEMS) return <Link href="/cart" className={className}>Cart is full. View it</Link>;
  return (
    <button type="button" className={className} onClick={() => { setCart([...cartNow(), id]); track("add", String(id)); }}>
      Add to cart
    </button>
  );
}

type WhatsAppProps = {
  number: string;
  message: string;
  /** What to count when tapped: a watch number, "cart" or "help". */
  counts?: string;
  className?: string;
  children: React.ReactNode;
};

export function WhatsAppButton({ number, message, counts, className = "button", children }: WhatsAppProps) {
  return (
    <a
      className={className}
      href={whatsappLink(number, message)}
      rel="noopener"
      onClick={(event) => {
        const ref = getRef();
        if (ref) event.currentTarget.href = whatsappLink(number, withRef(message, ref));
        if (counts) track("wa", counts);
      }}
    >
      {children}
    </a>
  );
}

/** The button at the top of every page. On a watch page its message carries the link to that watch. */
export function HeaderChat({ number, shopName, site }: { number: string; shopName: string; site: string }) {
  const path = usePathname();
  const message = path.startsWith("/watch/")
    ? `Hi ${shopName}, I have a question about this watch:\n${site}${path}`
    : `Hi ${shopName}, I need help choosing a watch.`;
  return (
    <WhatsAppButton className="button button-quiet header-chat" number={number} counts="help" message={message}>
      <ChatIcon />WhatsApp
    </WhatsAppButton>
  );
}

export function ShareButton({ title, url, className = "button button-quiet", children }:
  { title: string; url: string; className?: string; children: React.ReactNode }) {
  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    // Instagram's browser has no share sheet, so open WhatsApp's contact list instead.
    location.href = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
  }
  return <button type="button" className={className} onClick={share}>{children}</button>;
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
      <h2>Looking for a particular watch?</h2>
      <div>
        <label htmlFor="model">Tell us the model or your budget. We check the price and whether we can get it.</label>
        <div className="any-model-row">
          <input id="model" name="model" required maxLength={60} placeholder="Model or budget" autoComplete="off" />
          <button className="button button-quiet">Ask on WhatsApp</button>
        </div>
      </div>
    </form>
  );
}
