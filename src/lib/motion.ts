// Motion helpers for the shop and its admin. No library. Each works on plain elements, so it can be called
// from a React ref, an effect or a click handler. Everything still works if a helper never runs.

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const TRAVEL = "cubic-bezier(0.3, 0, 0, 1)";

/** One short buzz on Android. iPhones have no way to do this from a web page, so nothing may depend on it. */
export const buzz = () => { try { navigator.vibrate?.(10); } catch {} };

/* ---------- Photo keeps its place ---------- */

// Not View Transitions, on purpose. Tested in this framework: they held back every tap while the page was captured,
// drew the watch twice in the Safari engine, and custom styles for them crashed it. This is a copy and a transform.
let lifted: { path: string; src: string; img: DOMRect; tile: DOMRect; at: number } | null = null;

/** Once, in the shop's layout. Remembers where the tapped photo was. It never touches the link itself. */
export function carryPhotos() {
  const tap = (e: MouseEvent) => {
    const link = (e.target as Element).closest<HTMLAnchorElement>("a.card, a.lead-photo");
    // Only photos with a known dial: those have the same shape in every tile.
    const img = link?.querySelector<HTMLImageElement>(".ph:not(.is-whole) img");
    lifted = null;
    if (!link || !img?.naturalWidth || e.button || e.metaKey || e.ctrlKey || e.shiftKey || calm()) return;
    lifted = { path: link.pathname, src: img.currentSrc, img: img.getBoundingClientRect(), tile: img.parentElement!.getBoundingClientRect(), at: Date.now() };
  };
  const forget = () => { lifted = null; }; // scrolled on while the page was loading, or went back
  document.addEventListener("click", tap, true);
  addEventListener("scroll", forget, { passive: true });
  addEventListener("popstate", forget);
  return () => { document.removeEventListener("click", tap, true); removeEventListener("scroll", forget); removeEventListener("popstate", forget); };
}

/** In a layout effect of the watch page, with its first tile. The dial flies to its new place. Returns the clean-up. */
export function landPhoto(tile: Element | null) {
  const from = lifted;
  lifted = null;
  const photo = tile?.querySelector<HTMLImageElement>("img");
  if (!tile || !photo || tile.matches(".is-whole") || !from || from.path !== location.pathname || Date.now() - from.at > 5000) return () => {};
  const to = photo.getBoundingClientRect();
  const frame = tile.getBoundingClientRect();
  if (!to.width || !to.height) return () => {};
  const k = from.img.width / to.width;
  // A tile shows a part of its photo, so the copy is cut to the edges of each tile.
  const cut = (img: DOMRect, box: DOMRect, by: number) =>
    `inset(${[box.top - img.top, img.right - box.right, img.bottom - box.bottom, box.left - img.left].map((v) => `${Math.max(0, v / by)}px`).join(" ")})`;
  const copy = new Image();
  copy.src = from.src;
  copy.alt = "";
  copy.className = "carried";
  // A new page always starts at its top, so the scroll is added back.
  copy.style.cssText = `left:${to.left}px;top:${to.top + scrollY}px;width:${to.width}px;height:${to.height}px`;
  document.body.appendChild(copy);
  photo.style.visibility = "hidden";
  const fly = copy.animate([
    { transform: `translate(${from.img.left - to.left}px, ${from.img.top - to.top - scrollY}px) scale(${k})`, clipPath: cut(from.img, from.tile, k) },
    { transform: "none", clipPath: cut(to, frame, 1) },
  ], { duration: 260, easing: TRAVEL });
  const end = () => {
    photo.style.visibility = "";
    copy.remove();
    removeEventListener("touchstart", end);
    removeEventListener("wheel", end);
  };
  addEventListener("touchstart", end, { passive: true });
  addEventListener("wheel", end, { passive: true });
  fly.finished.then(end, end);
  return end;
}

/** A tapped photo opens large from where it was. Call right after showModal(). Both use object-fit: contain. */
export function grow(img: HTMLImageElement, from: DOMRect) {
  if (calm()) return void img.animate({ opacity: [0, 1] }, 160);
  const to = img.getBoundingClientRect();
  const fit = (r: DOMRect) => Math.min(r.width / (img.naturalWidth || r.width), r.height / (img.naturalHeight || r.height));
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  img.animate({ transform: [`translate(${x}px, ${y}px) scale(${fit(from) / fit(to)})`, "none"] }, { duration: 260, easing: TRAVEL });
}

/* ---------- Gallery ---------- */

/**
 * The signature: hold a photo and a watchmaker's loupe shows that spot, above the finger.
 * A swipe still swipes, a tap still opens the photo, a pinch still pinches. Fingers and pens only.
 */
export function loupe(strip: HTMLElement, { zoom = 2.6, hold = 230, onUse }: { zoom?: number; hold?: number; onUse?: () => void } = {}) {
  strip.classList.add("loupe-area");
  let timer = 0, glass: HTMLElement | null = null, inner: HTMLImageElement | null = null;
  let photo: HTMLImageElement | null = null, start = { x: 0, y: 0 }, swallow = false;
  let area = { left: 0, top: 0, w: 0, h: 0 }, size = 0;

  const place = (x: number, y: number) => {
    if (!glass || !inner) return;
    // The spot under the finger, kept on the photo.
    const px = Math.min(area.w, Math.max(0, x - area.left)), py = Math.min(area.h, Math.max(0, y - area.top));
    inner.style.transform = `translate(${size / 2 - px * zoom}px, ${size / 2 - py * zoom}px)`;
    const gx = Math.min(innerWidth - size - 4, Math.max(4, x - size / 2));
    // Above the finger. Near the top of the screen it slides beside the finger instead.
    const above = y - size - 28, gy = Math.max(8, above);
    const aside = above < 8 ? (x > innerWidth / 2 ? -1 : 1) * Math.min(size * 0.75, (8 - above) * 1.2) : 0;
    glass.style.transform = `translate(${Math.min(innerWidth - size - 4, Math.max(4, gx + aside))}px, ${gy}px)`;
  };
  const open = () => {
    if (!photo?.naturalWidth) return;
    const box = photo.getBoundingClientRect();
    const fit = Math.min(box.width / photo.naturalWidth, box.height / photo.naturalHeight);
    const w = photo.naturalWidth * fit, h = photo.naturalHeight * fit;
    area = { left: box.left + (box.width - w) / 2, top: box.top + (box.height - h) / 2, w, h };
    glass = document.createElement("div");
    glass.className = "loupe";
    glass.setAttribute("aria-hidden", "true");
    const round = document.createElement("span");
    inner = document.createElement("img");
    inner.src = photo.currentSrc;
    inner.style.width = `${w * zoom}px`;
    inner.style.height = `${h * zoom}px`;
    round.appendChild(inner);
    glass.appendChild(round);
    document.body.appendChild(glass);
    size = glass.offsetWidth;
    place(start.x, start.y);
    swallow = true;
    buzz();
    onUse?.();
  };
  const close = () => {
    clearTimeout(timer);
    const old = glass;
    glass = inner = null;
    if (!old) return;
    old.dataset.off = "";
    setTimeout(() => old.remove(), 160);
  };
  const down = (e: TouchEvent) => {
    swallow = false;
    close();
    if (e.touches.length > 1) return; // a pinch
    photo = (e.target as Element).closest("li:not(.is-film)")?.querySelector("img") ?? null;
    start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    timer = window.setTimeout(open, hold);
  };
  const move = (e: TouchEvent) => {
    const t = e.touches[0];
    if (glass) { if (e.cancelable) e.preventDefault(); place(t.clientX, t.clientY); }
    else if (Math.hypot(t.clientX - start.x, t.clientY - start.y) > 8) clearTimeout(timer);
  };
  const click = (e: Event) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } };
  const menu = (e: Event) => { if (timer && photo) e.preventDefault(); };
  strip.addEventListener("touchstart", down, { passive: true });
  strip.addEventListener("touchmove", move, { passive: false }); // must be able to stop the scroll while the glass is out
  strip.addEventListener("touchend", close);
  strip.addEventListener("touchcancel", close);
  strip.addEventListener("click", click, true);
  strip.addEventListener("contextmenu", menu);
  return () => {
    close();
    strip.removeEventListener("touchstart", down);
    strip.removeEventListener("touchmove", move);
    strip.removeEventListener("touchend", close);
    strip.removeEventListener("touchcancel", close);
    strip.removeEventListener("click", click, true);
    strip.removeEventListener("contextmenu", menu);
  };
}

/* ---------- WhatsApp ---------- */

export type HandOver = "idle" | "opening" | "stuck";

/**
 * Call it in the link's onClick and let the link do its work. It never opens anything itself.
 * "stuck" means the page is still in front after `wait`: show the other ways to reach the shop.
 * A phone cannot tell a page that WhatsApp is missing, so the words must say "if it did not open".
 */
export function handOver(say: (state: HandOver) => void, wait = 3500) {
  let timer = 0, left = false;
  const stop = () => {
    clearTimeout(timer);
    document.removeEventListener("visibilitychange", seen);
    removeEventListener("pagehide", gone);
    removeEventListener("pageshow", back);
    removeEventListener("blur", pause);
    removeEventListener("focus", resume);
  };
  const gone = () => { left = true; clearTimeout(timer); };
  const done = () => { stop(); say("idle"); };
  const seen = () => { if (document.hidden) gone(); else if (left) done(); };
  const back = (e: PageTransitionEvent) => { if (e.persisted) done(); };
  // An "Open in WhatsApp?" question takes the focus. The clock waits until it is answered.
  const pause = () => clearTimeout(timer);
  const resume = () => { if (!left) arm(1200); };
  const arm = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(() => { stop(); if (!left) say("stuck"); }, ms); };
  say("opening");
  document.addEventListener("visibilitychange", seen);
  addEventListener("pagehide", gone);
  addEventListener("pageshow", back);
  addEventListener("blur", pause);
  addEventListener("focus", resume);
  arm(wait);
  return stop;
}

/** The phone's own share sheet, or a copied link. The button only says "copied" when it is. */
export async function shareOrCopy(title: string, url: string): Promise<"shared" | "copied" | "cancelled" | "failed"> {
  if (navigator.share) {
    try { await navigator.share({ title, url }); return "shared"; }
    catch (error) { if ((error as Error).name === "AbortError") return "cancelled"; }
  }
  try { await navigator.clipboard.writeText(url); return "copied"; } catch { return "failed"; }
}

/* ---------- Lists, bars and sheets ---------- */

/** After a filter: the list is already new, this only marks that it is. Not while typing. */
export const refreshed = (list: Element) => void list.animate({ opacity: [0.35, 1] }, { duration: 180, easing: "ease-out" });

/* ---------- Admin ---------- */

/** Instead of a shake: go to the first thing to fix, put the cursor in it and ring it once. */
export function pointAt(field: HTMLElement, box: HTMLElement = field.closest<HTMLElement>("fieldset.choice") ?? field.closest<HTMLElement>("fieldset, label") ?? field) {
  field.focus({ preventScroll: true });
  box.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
  box.classList.remove("look-here");
  void box.offsetWidth;
  box.classList.add("look-here");
  setTimeout(() => box.classList.remove("look-here"), 950);
}

/** The name or price that just filled itself in glows once. A colour, so it is fine with less motion. */
export const filledIn = (input: HTMLElement) =>
  void input.animate({ backgroundColor: ["color-mix(in srgb, currentColor 14%, transparent)", "transparent"] }, { duration: 700, easing: "ease-out" });

/** Sends one file and reports the bytes that have really gone. `fetch` cannot do this. */
export function sendFile(path: string, body: Blob, onSent: (bytes: number) => void, { minutes = 2, signal }: { minutes?: number; signal?: AbortSignal } = {}) {
  return new Promise<{ id?: string }>((ok, fail) => {
    const x = new XMLHttpRequest();
    x.open("POST", path);
    x.setRequestHeader("Content-Type", body.type || "image/jpeg");
    x.timeout = minutes * 60_000;
    signal?.addEventListener("abort", () => x.abort(), { once: true });
    x.onabort = () => fail(new Error("Stopped."));
    x.upload.onprogress = (e) => onSent(e.loaded);
    x.onload = () => {
      let answer: { id?: string; error?: string } = {};
      try { answer = JSON.parse(x.responseText); } catch {}
      if (x.status >= 200 && x.status < 300) ok(answer);
      else fail(new Error(answer.error ?? "Upload failed. Try again."));
    };
    x.onerror = x.ontimeout = () => fail(new TypeError("No internet"));
    x.send(body);
  });
}

/** To-do lines that were there last time and are gone now, so they can be shown once with a tick. */
export function finishedJobs(now: { key: string; text: string }[], store = "mw_jobs") {
  try {
    const old: { key: string; text: string }[] = JSON.parse(localStorage.getItem(store) ?? "[]");
    localStorage.setItem(store, JSON.stringify(now));
    return old.filter((o) => !now.some((n) => n.key === o.key));
  } catch { return []; }
}
