"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CartLink, HelpButton } from "./buttons";
import { CloseIcon, PinIcon, SearchIcon, WatchIcon } from "./icons";

/**
 * On a phone everything to tap is in a bar at the bottom, where the thumb already is; the top only says whose shop it is.
 * A watch page has its own bar for asking, so there Search and Cart stay at the top. A computer has them at the top always.
 */
export function SiteHeader({ logo, links, number, shopName }:
  { logo: React.ReactNode; links: [href: string, label: string][]; number: string; shopName: string }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => setOpen(false), [path]);
  // Closing it also puts the phone's keyboard away.
  useEffect(() => { if (!open) box.current?.blur(); }, [open]);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { const at = e.target as Element; if (!form.current?.contains(at) && !at.closest(".to-search")) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", escape); };
  }, [open]);
  // An iPhone opens its keyboard only for a focus that happens inside the tap itself.
  const search = () => { setOpen(!open); if (!open) box.current?.focus({ preventScroll: true }); };
  const here = (href: string) => (path === href ? "page" : undefined);
  return (
    <>
      <header className="top">
        <div className="top-row">
          <Link href="/" className="top-logo" aria-label={`${shopName}, home`}>{logo}</Link>
          <nav aria-label="Main">{links.map(([href, label]) => <Link key={href} href={href} aria-current={here(href)}>{label}</Link>)}</nav>
          <button type="button" className="to-search" aria-label="Search watches" aria-expanded={open} onClick={search}><SearchIcon /></button>
          <CartLink />
        </div>
        <form ref={form} className={`top-search${open ? " is-open" : ""}`} action="/watches" role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = box.current?.value.trim();
            const to = q ? `/watches?q=${encodeURIComponent(q)}` : "/watches";
            setOpen(false);
            box.current?.blur();
            // The list reads its address when it opens, so from the list itself it has to open again.
            if (path === "/watches") location.href = to; else router.push(to);
          }}>
          <input ref={box} type="search" name="q" enterKeyHint="search" placeholder="Brand or model number" aria-label="Brand or model number"
            autoComplete="off" autoCorrect="off" spellCheck={false} tabIndex={open ? undefined : -1} />
          <button type="button" aria-label="Close search" tabIndex={open ? undefined : -1} onClick={() => setOpen(false)}><CloseIcon /></button>
        </form>
      </header>
      <nav className="thumb" aria-label="Quick actions">
        <Link href="/watches" aria-current={here("/watches")}><WatchIcon />Watches</Link>
        <button type="button" className="to-search" aria-expanded={open} onClick={search}><SearchIcon />Search</button>
        <Link href="/visit" aria-current={here("/visit")}><PinIcon />Visit</Link>
        <CartLink label />
        <HelpButton number={number} shopName={shopName} />
      </nav>
    </>
  );
}
