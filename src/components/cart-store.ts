"use client";

import { useSyncExternalStore } from "react";
import { cleanRef, MAX_ITEMS } from "@/lib/pricing";

// The cart is a list of watch numbers kept on the phone. Prices are always asked afresh.
const KEY = "mw_cart";
const listeners = new Set<() => void>();
let memory = "[]"; // for browsers that refuse storage

const read = () => {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
};

const parse = (raw: string): number[] => {
  try {
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((n) => Number.isInteger(n)).slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
};

export function setCart(ids: number[]) {
  memory = JSON.stringify([...new Set(ids)].slice(0, MAX_ITEMS));
  try {
    localStorage.setItem(KEY, memory);
  } catch {}
  for (const notify of listeners) notify();
}

export const cartNow = () => parse(read());

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

/** `null` until the browser has been asked, so the server never guesses. */
export function useCart(): number[] | null {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  return raw === null ? null : parse(raw);
}

/** Counts an action without saying who did it. */
export function track(k: "add" | "wa" | "miss" | "wanted" | "ref", v: string) {
  try {
    navigator.sendBeacon("/api/e", JSON.stringify({ k, v }));
  } catch {}
}

export function getRef() {
  try {
    return sessionStorage.getItem("mw_ref") ?? "";
  } catch {
    return "";
  }
}

export function rememberRef() {
  const ref = cleanRef(new URLSearchParams(location.search).get("ref"));
  if (!ref || ref === getRef()) return;
  try {
    sessionStorage.setItem("mw_ref", ref);
  } catch {}
  track("ref", ref);
}
