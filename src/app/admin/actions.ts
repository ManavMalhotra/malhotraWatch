"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/auth";
import { CART_STATUS } from "@/lib/cart-status";
import { isCode } from "@/lib/carts";
import { DEFAULT_SETTINGS, loadShop } from "@/lib/data";
import { query, transaction, type Statement } from "@/lib/db";
import { allow, forget } from "@/lib/limits";
import { PHOTO_KINDS, readFrame, writeFrame } from "@/lib/frame";
import { today } from "@/lib/pricing";
import { refreshShop } from "@/lib/refresh";
import { visitorKey } from "@/lib/request";
import { SPEC_FIELDS } from "@/lib/specs";
import { bucket, photoKey, videoKey } from "@/lib/storage";

export type FormState = { error?: string };

class Invalid extends Error {}

const text = (f: FormData, key: string, max = 200) => String(f.get(key) ?? "").trim().slice(0, max);

function required(f: FormData, key: string, label: string, max?: number) {
  const value = text(f, key, max);
  if (!value) throw new Invalid(`Fill in ${label}.`);
  return value;
}

function amount(f: FormData, key: string, label: string) {
  const value = Number(text(f, key));
  if (!Number.isInteger(value) || value < 1 || value > 10_000_000) throw new Invalid(`${label} must be a whole number in rupees.`);
  return value;
}

const ids = (f: FormData, key: string) => f.getAll(key).map(Number).filter((n) => Number.isInteger(n) && n > 0);
const imageIds = (f: FormData, key: string) =>
  [...new Set(text(f, key, 2000).split(","))].filter((id) => /^[a-f0-9]{32}$/.test(id));

const slugify = (s: string) =>
  `${s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "item"}-${randomBytes(2).toString("hex")}`;

/** Runs a save. The work returns the page to open next, which then says that it is done. */
async function saving(work: () => Promise<string>): Promise<FormState> {
  await requireAdmin();
  let next: string;
  try {
    next = await work();
  } catch (error) {
    if (error instanceof Invalid) return { error: error.message };
    console.error(error);
    return { error: "Could not save. Check your internet and try again." };
  }
  await removeUnusedImages().catch(console.error);
  refreshShop();
  redirect(next);
}

/** Photos and films that were uploaded but never saved, or were removed. A day's grace protects open forms. */
async function removeUnusedImages() {
  await query("delete from watches where deleted_at < now() - interval '30 days'");
  const rows = await query<{ id: string }>(`delete from images where created_at < now() - interval '1 day'
    and id not in (select image_id from watch_images)
    and id not in (select video from watches where video <> '')
    and id not in (select image_id from collections where image_id is not null)
    and id not in (select image_id from promos where image_id is not null)
    and not exists (select 1 from settings where key = 'shopPhotos' and strpos(value, images.id) > 0)
    returning id`);
  if (rows.length) await bucket().delete(rows.flatMap((r) => [photoKey(r.id), photoKey(`${r.id}-s`), photoKey(`${r.id}-p`), videoKey(r.id)]));
}

export async function login(_: FormState, f: FormData): Promise<FormState> {
  const key = `login:${visitorKey(await headers())}`;
  if (!(await allow(key, 8, 15 * 60))) return { error: "Too many tries. Wait 15 minutes and try again." };
  if (!passwordMatches(String(f.get("password") ?? ""))) return { error: "Wrong password. Try again." };
  await forget(key);
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

export async function saveWatch(id: number | null, _: FormState, f: FormData) {
  return saving(async () => {
    const brand = required(f, "brand", "the brand", 60);
    const name = required(f, "name", "the watch name", 120);
    const price = amount(f, "price", "Selling price");
    const mrp = text(f, "mrp") ? amount(f, "mrp", "MRP") : null;
    if (mrp !== null && mrp < price) throw new Invalid("Selling price cannot be more than the MRP.");
    const gender = ["men", "women", "unisex"].includes(text(f, "gender")) ? text(f, "gender") : "unisex";
    const status = ["in_shop", "on_order", "sold", "hidden"].includes(text(f, "status")) ? text(f, "status") : "hidden";
    const days = status === "on_order" ? Number(text(f, "orderDays")) : null;
    if (days !== null && (!Number.isInteger(days) || days < 1 || days > 90))
      throw new Invalid("For a watch on order, write how many days it takes (1 to 90).");
    const warranty = text(f, "warranty", 120);
    const bill = f.get("bill") === "on";
    if (status !== "hidden" && (!warranty || !bill))
      throw new Invalid("Buyers must see the warranty and bill. Fill in both, or choose Hidden.");
    const pieces = status === "in_shop" || status === "hidden" ? Number(text(f, "pieces") || 1) : 0;
    if (!Number.isInteger(pieces) || pieces < 0 || pieces > 999 || (status === "in_shop" && !pieces))
      throw new Invalid("Pieces must be a whole number from 1 to 999.");
    const cost = text(f, "cost") ? amount(f, "cost", "What you paid") : null;
    // The usual details have their own boxes. They are kept as lines, together with anything else he wrote.
    const specs = [
      ...SPEC_FIELDS.flatMap(({ label }) => { const v = text(f, `spec:${label}`, 80).replace(/\s+/g, " "); return v ? [`${label}: ${v}`] : []; }),
      text(f, "specs", 2000),
    ].filter(Boolean).join("\n");
    const values = [name, brand, text(f, "reference", 60), gender, price, mrp, warranty, bill,
      text(f, "description", 3000), specs, status, days, f.get("featured") === "on", pieces, cost, imageIds(f, "video")[0] ?? ""];

    // A new watch gets its number from the database inside the same transaction.
    const own = id ? "$1::int" : "currval(pg_get_serial_sequence('watches', 'id'))::int";
    const also = (params: unknown[]) => (id ? [id, ...params] : params);
    const n = (position: number) => `$${position + (id ? 1 : 0)}`;
    const images = imageIds(f, "images").slice(0, 8);
    const kinds = text(f, "kinds", 200).split(",").map((k) => ((PHOTO_KINDS as readonly string[]).includes(k) ? k : ""));
    const frame = readFrame(text(f, "frame"));
    const statements: Statement[] = id
      ? [
          [`update watches set name=$1, brand=$2, reference=$3, gender=$4, price=$5, mrp=$6, warranty=$7, bill=$8,
              description=$9, specs=$10, status=$11, order_days=$12, featured=$13, pieces=$14, cost=$15, video=$16 where id=$17`, [...values, id]],
          ["delete from watch_images where watch_id = $1", [id]],
          ["delete from collection_watches where watch_id = $1", [id]],
        ]
      : [[`insert into watches (name, brand, reference, gender, price, mrp, warranty, bill, description, specs, status, order_days, featured, pieces, cost, video, slug)
              values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) returning id`, [...values, slugify(`${brand} ${name}`)]]];
    statements.push(
      [`insert into watch_images (watch_id, image_id, position, kind)
          select ${own}, t.image, t.position::int - 1, t.kind from unnest(${n(1)}::text[], ${n(2)}::text[]) with ordinality as t(image, kind, position)`,
        also([images, images.map((_, i) => kinds[i] ?? "")])],
      [`insert into collection_watches (collection_id, watch_id)
          select c.id, ${own} from collections c where c.id = any(${n(1)}::int[])`, also([ids(f, "collections")])],
    );
    if (images[0]) statements.push(["update images set frame = $1 where id = $2", [frame ? writeFrame(frame) : "", images[0]]]);
    const [saved] = await transaction(statements);
    const number = id ?? saved[0].id;
    const draft = /^\d{1,15}$/.test(text(f, "draft")) ? `&draft=${text(f, "draft")}` : "";
    return `/admin/watches${f.get("next") ? "/new" : ""}?saved=${number}${draft}`;
  });
}

export async function setWatchFlag(id: number, change: "feature" | "unfeature" | "in_shop" | "sold" | "hidden") {
  await requireAdmin();
  if (change === "feature" || change === "unfeature")
    await query("update watches set featured = $1 where id = $2", [change === "feature", id]);
  else if (change === "sold" || change === "hidden")
    await query(`update watches set status = $1, order_days = null, pieces = case when $1 = 'sold' then 0 else pieces end where id = $2`, [change, id]);
  else if (change === "in_shop") {
    const rows = await query(
      "update watches set status = 'in_shop', order_days = null, pieces = greatest(pieces, 1) where id = $1 and warranty <> '' and bill returning id",
      [id],
    );
    if (!rows.length) redirect(`/admin/watches/${id}?missing=1`);
  }
  refreshShop();
}

export async function deleteWatch(id: number) {
  await requireAdmin();
  await query("update watches set deleted_at = now() where id = $1", [id]);
  refreshShop();
  redirect(`/admin/watches?binned=${id}`);
}

export async function restoreWatch(id: number) {
  await requireAdmin();
  await query("update watches set deleted_at = null where id = $1", [id]);
  refreshShop();
  redirect("/admin/watches?did=restore&n=1");
}

/** Changes the price, MRP and number of pieces straight from the list. */
export async function quickEdit(id: number, _: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  try {
    const price = amount(f, "price", "Selling price");
    const mrp = text(f, "mrp") ? amount(f, "mrp", "MRP") : null;
    if (mrp !== null && mrp < price) throw new Invalid("Selling price cannot be more than the MRP.");
    const pieces = Number(text(f, "pieces"));
    if (!Number.isInteger(pieces) || pieces < 0 || pieces > 999) throw new Invalid("Pieces must be a whole number from 0 to 999.");
    // No pieces left means sold. A sold watch that has pieces again is back in the shop.
    await query(`update watches set price = $1, mrp = $2, pieces = $3,
      status = case when status = 'in_shop' and $3 = 0 then 'sold' when status = 'sold' and $3 > 0 and warranty <> '' and bill then 'in_shop' else status end
      where id = $4`, [price, mrp, pieces, id]);
  } catch (error) {
    if (error instanceof Invalid) return { error: error.message };
    console.error(error);
    return { error: "Could not save. Check your internet and try again." };
  }
  refreshShop();
  return {};
}

const BULK: Record<string, string> = {
  show: "update watches set status = 'in_shop', order_days = null, pieces = greatest(pieces, 1) where id = any($1::int[]) and warranty <> '' and bill returning id",
  hide: "update watches set status = 'hidden' where id = any($1::int[]) returning id",
  feature: "update watches set featured = true where id = any($1::int[]) returning id",
  unfeature: "update watches set featured = false where id = any($1::int[]) returning id",
  bin: "update watches set deleted_at = now() where id = any($1::int[]) returning id",
  restore: "update watches set deleted_at = null where id = any($1::int[]) returning id",
  erase: "delete from watches where id = any($1::int[]) and deleted_at is not null returning id",
  // To the nearest ten rupees, and never above the MRP.
  price: `update watches set price = least(coalesce(mrp, 10000000), greatest(1, (round(price * (100 + $2::int) / 1000.0) * 10)::int))
    where id = any($1::int[]) returning id`,
  collect: `insert into collection_watches (watch_id, collection_id) select w.id, c.id from watches w, collections c
    where w.id = any($1::int[]) and c.id = $2::int on conflict do nothing returning watch_id`,
};

/** The list as he was looking at it, with what just happened added. */
function listAgain(back: unknown, news: Record<string, string> = {}) {
  const old = new URLSearchParams(typeof back === "string" ? back.slice(0, 300) : "");
  const p = new URLSearchParams();
  for (const key of ["status", "q", "brand", "sort", "show"]) if (old.get(key)) p.set(key, old.get(key)!);
  for (const [key, value] of Object.entries(news)) p.set(key, value);
  return p.size ? `/admin/watches?${p}` : "/admin/watches";
}

/** One change for every ticked watch. */
export async function bulkWatches(f: FormData) {
  await requireAdmin();
  const picked = ids(f, "ids").slice(0, 500);
  const what = text(f, "do");
  let news: Record<string, string> = {};
  if (picked.length && Object.hasOwn(BULK, what)) {
    const value = Number(text(f, what === "price" ? "percent" : "collection"));
    const needsValue = what === "price" || what === "collect";
    const fine = !needsValue || (Number.isInteger(value) && value !== 0 && (what === "collect" ? value > 0 : Math.abs(value) <= 50));
    if (fine) {
      const rows = await query(BULK[what], needsValue ? [picked, value] : [picked]);
      news = { did: what, n: String(rows.length), of: String(picked.length) };
      refreshShop();
    } else news = { bad: what };
  }
  redirect(listAgain(text(f, "back", 300), news));
}

/** Writes down one sale at today's price and takes one piece out of stock. The last piece marks the watch as sold. */
export async function sellOne(id: number, code: string | null, back?: unknown) {
  await requireAdmin();
  const watch = (await loadShop()).watches.find((w) => w.id === id);
  if (!watch) redirect("/admin/watches");
  const cart = code && isCode(code) ? code : null;
  const statements: Statement[] = [
    [`insert into sales (watch_id, title, price, cost, took, source, sold_on)
        select id, $2::text, $3::int, cost, case when status = 'in_shop' then 1 else 0 end, $4::text, $5::text
        from watches where id = $1 and status in ('in_shop', 'on_order') returning id`,
      [id, `${watch.brand} ${watch.name}${watch.reference ? ` (${watch.reference})` : ""}`, watch.price, cart ? `cart ${cart}` : "shop", today()]],
    [`update watches set pieces = greatest(pieces - 1, 0), status = case when pieces <= 1 then 'sold' else status end
        where id = $1 and status = 'in_shop'`, [id]],
  ];
  if (cart) statements.push(["update carts set status = 'sold' where code = $1", [cart]]);
  const [sold] = await transaction(statements);
  refreshShop();
  redirect(listAgain(back, sold.length ? { sold: String(sold[0].id) } : {}));
}

/** Takes a sale back and puts its piece in the shop again. `back` is the stock list he came from, if he did. A form adds its own data there. */
export async function undoSale(id: number, back?: unknown) {
  await requireAdmin();
  await transaction([
    [`update watches w set pieces = w.pieces + s.took, status = case when s.took = 1 and w.status = 'sold' then 'in_shop' else w.status end
        from sales s where s.id = $1 and w.id = s.watch_id`, [id]],
    // The buyer's enquiry is open again too, unless something else from it was sold.
    [`update carts c set status = 'talking' from sales s where s.id = $1 and s.source = 'cart ' || c.code
        and not exists (select 1 from sales o where o.source = s.source and o.id <> s.id)`, [id]],
    ["delete from sales where id = $1", [id]],
  ]);
  refreshShop();
  redirect(typeof back === "string" ? listAgain(back, { undone: "1" }) : "/admin/sales?undone=1");
}

export async function saveSale(id: number, _: FormState, f: FormData): Promise<FormState> {
  return saving(async () => {
    const price = amount(f, "price", "Sold for");
    const cost = text(f, "cost") ? amount(f, "cost", "What you paid") : null;
    const day = text(f, "soldOn");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today()) throw new Invalid("Choose the day it was sold. It cannot be in the future.");
    await query("update sales set price = $1, cost = $2, sold_on = $3, note = $4 where id = $5", [price, cost, day, text(f, "note", 300), id]);
    return `/admin/sales?month=${day.slice(0, 7)}&saved=1`;
  });
}

export async function saveEnquiry(code: string, f: FormData) {
  await requireAdmin();
  const status = text(f, "status");
  // Saving only the note leaves the status as it is.
  if (isCode(code) && (!status || Object.hasOwn(CART_STATUS, status)))
    await query("update carts set status = coalesce(nullif($1, ''), status), note = $2 where code = $3", [status, text(f, "note", 500), code]);
  revalidatePath("/admin/carts");
}

export async function saveCollection(id: number | null, _: FormState, f: FormData) {
  return saving(async () => {
    const title = required(f, "title", "the collection name", 80);
    const values = [title, text(f, "description", 600), imageIds(f, "image")[0] ?? null, f.get("visible") === "on"];
    const watches = ids(f, "watches");
    await transaction(id
      ? [
          ["update collections set title=$1, description=$2, image_id=$3, visible=$4 where id=$5", [...values, id]],
          ["delete from collection_watches where collection_id = $1", [id]],
          ["insert into collection_watches (collection_id, watch_id) select $1::int, w.id from watches w where w.id = any($2::int[])", [id, watches]],
        ]
      : [
          ["insert into collections (title, description, image_id, visible, slug) values ($1,$2,$3,$4,$5)", [...values, slugify(title)]],
          [`insert into collection_watches (collection_id, watch_id)
              select currval(pg_get_serial_sequence('collections', 'id'))::int, w.id from watches w where w.id = any($1::int[])`, [watches]],
        ]);
    return "/admin/collections?saved=1";
  });
}

export async function deleteCollection(id: number) {
  await requireAdmin();
  // An offer on a deleted collection is switched off, so it cannot spread to every watch.
  await transaction([
    ["update promos set active = false where collection_id = $1", [id]],
    ["delete from collections where id = $1", [id]],
  ]);
  refreshShop();
  redirect("/admin/collections?deleted=1");
}

export async function savePromo(id: number | null, _: FormState, f: FormData) {
  return saving(async () => {
    const title = required(f, "title", "the offer name", 80);
    const percent = Number(text(f, "percent") || 0);
    if (!Number.isInteger(percent) || percent < 0 || percent > 90) throw new Invalid("Discount must be a whole number from 0 to 90.");
    const starts = text(f, "startsOn");
    const ends = text(f, "endsOn");
    if (![starts, ends].every((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))) throw new Invalid("Choose the start and end dates.");
    if (ends < starts) throw new Invalid("The end date is before the start date.");
    const values = [title, text(f, "body", 300), percent, ids(f, "collectionId")[0] ?? null,
      imageIds(f, "image")[0] ?? null, starts, ends, f.get("active") === "on"];
    if (id) await query("update promos set title=$1, body=$2, percent=$3, collection_id=$4, image_id=$5, starts_on=$6, ends_on=$7, active=$8 where id=$9", [...values, id]);
    else await query("insert into promos (title, body, percent, collection_id, image_id, starts_on, ends_on, active) values ($1,$2,$3,$4,$5,$6,$7,$8)", values);
    return "/admin/offers?saved=1";
  });
}

export async function deletePromo(id: number) {
  await requireAdmin();
  await query("delete from promos where id = $1", [id]);
  refreshShop();
  redirect("/admin/offers?deleted=1");
}

export async function saveSettings(_: FormState, f: FormData) {
  return saving(async () => {
    required(f, "shopName", "the shop name");
    let whatsapp = text(f, "whatsapp").replace(/\D/g, "").replace(/^0+/, "");
    if (whatsapp.length === 10) whatsapp = `91${whatsapp}`;
    if (!/^91[6-9]\d{9}$/.test(whatsapp)) throw new Invalid("WhatsApp number must be a 10-digit Indian mobile number.");
    const instagram = text(f, "instagram");
    if (instagram && !/^https:\/\/(www\.)?instagram\.com\/[\w.]+\/?$/.test(instagram))
      throw new Invalid("Instagram link should look like https://www.instagram.com/yourshop");
    const checked: Record<string, string> = { whatsapp, shopPhotos: imageIds(f, "shopPhotos").slice(0, 4).join(",") };
    await transaction(Object.keys(DEFAULT_SETTINGS).map((key) => [
      "insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
      [key, checked[key] ?? text(f, key, 2000)],
    ]));
    return "/admin/shop?saved=1";
  });
}
