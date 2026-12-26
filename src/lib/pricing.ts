import type { CartItem, Promo, Watch, WatchStatus, WatchSummary } from "./types";

export const MAX_ITEMS = 12;
/** The budgets buyers can choose, in rupees. */
export const BUDGETS = [5000, 10000, 15000, 25000, 40000];

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const formatDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });

/** Offers never add together: a watch gets the single biggest one that covers it. */
export function bestPromo(promos: Promo[], collectionIds: number[]) {
  return promos
    .filter((p) => p.percent > 0 && (p.collectionId === null || collectionIds.includes(p.collectionId)))
    .sort((a, b) => b.percent - a.percent)[0];
}

/** The struck-through price: MRP if there is one, otherwise the price before the offer. */
export function wasPrice(w: Pick<Watch, "price" | "basePrice" | "mrp">) {
  const was = w.mrp ?? w.basePrice;
  return was > w.price ? was : null;
}

export function availability(status: WatchStatus, orderDays: number | null) {
  if (status === "sold") return "Sold";
  if (status === "on_order") return orderDays ? `On order, about ${orderDays} days` : "On order";
  return "In the shop";
}

export const summarise = (w: Watch): WatchSummary => ({
  id: w.id, slug: w.slug, brand: w.brand, name: w.name, reference: w.reference, gender: w.gender,
  price: w.price, status: w.status, orderDays: w.orderDays, was: wasPrice(w), image: w.images[0] ?? null, frame: w.frame, film: Boolean(w.video),
});

export function whatsappLink(number: string, message: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}

/** The short code on a Reel, post or ad link, so the shop knows which one brought the buyer. */
export const cleanRef = (value: unknown) =>
  String(value ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 20);

export const withRef = (message: string, ref: string) => (ref ? `${message}\n(ref: ${ref})` : message);

/** The site's public address, for links sent to buyers. Server side only. */
export const siteUrl = () => (process.env.SITE_URL || "http://localhost:3001").replace(/\/+$/, "");

const describe = (w: Watch, url: string) => [
  `${w.brand} ${w.name}`,
  w.reference ? `Model: ${w.reference}` : null,
  `Price: ${rupees(w.price)}`,
  availability(w.status, w.orderDays),
  url,
].filter(Boolean).join("\n");

export const watchMessage = (shopName: string, w: Watch, url: string) =>
  `Hi ${shopName}, is this watch available?\n\n${describe(w, url)}`;

export const videoMessage = (shopName: string, w: Watch, url: string) =>
  `Hi ${shopName}, can you show me this watch on a live video?\n\n${describe(w, url)}`;

const line = (i: CartItem) => `${i.brand} ${i.name}${i.reference ? ` (${i.reference})` : ""}, ${rupees(i.price)}`;

/** Both read as a question: a message costs a stranger less courage than an order. */
export function cartMessage(shopName: string, items: CartItem[], url: string) {
  if (items.length === 1)
    return `Hi ${shopName}, is this watch available?\n\n${line(items[0])}\n\nMy list: ${url}`;
  return `Hi ${shopName}, help me choose between these:\n\n${items.map((i, n) => `${n + 1}. ${line(i)}`).join("\n")}\n\nMy list: ${url}`;
}

/** Sample listings are for trying the website. Search engines are asked to leave them out. */
export const isSample = (slug: string) => slug.startsWith("demo-");
