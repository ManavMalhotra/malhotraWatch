"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/auth";
import { DEFAULT_SETTINGS } from "@/lib/data";
import { query, transaction, type Statement } from "@/lib/db";
import { allow, forget } from "@/lib/limits";
import { visitorKey } from "@/lib/request";
import { bucket, photoKey } from "@/lib/storage";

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
  revalidatePath("/", "layout");
  redirect(next);
}

/** Photos that were uploaded but never saved, or were removed. A day's grace protects open forms. */
async function removeUnusedImages() {
  const rows = await query<{ id: string }>(`delete from images where created_at < now() - interval '1 day'
    and id not in (select image_id from watch_images)
    and id not in (select image_id from collections where image_id is not null)
    and id not in (select image_id from promos where image_id is not null)
    and not exists (select 1 from settings where key = 'shopPhotos' and strpos(value, images.id) > 0)
    returning id`);
  if (rows.length) await bucket().delete(rows.flatMap((r) => [photoKey(r.id), photoKey(`${r.id}-s`)]));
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
    const values = [name, brand, text(f, "reference", 60), gender, price, mrp, warranty, bill,
      text(f, "description", 3000), text(f, "specs", 2000), status, days, f.get("featured") === "on"];

    // A new watch gets its number from the database inside the same transaction.
    const own = id ? "$1::int" : "currval(pg_get_serial_sequence('watches', 'id'))::int";
    const also = (params: unknown[]) => (id ? [id, ...params] : params);
    const n = (position: number) => `$${position + (id ? 1 : 0)}`;
    const images = imageIds(f, "images").slice(0, 8);
    const statements: Statement[] = id
      ? [
          [`update watches set name=$1, brand=$2, reference=$3, gender=$4, price=$5, mrp=$6, warranty=$7, bill=$8,
              description=$9, specs=$10, status=$11, order_days=$12, featured=$13 where id=$14`, [...values, id]],
          ["delete from watch_images where watch_id = $1", [id]],
          ["delete from collection_watches where watch_id = $1", [id]],
        ]
      : [[`insert into watches (name, brand, reference, gender, price, mrp, warranty, bill, description, specs, status, order_days, featured, slug)
              values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) returning id`, [...values, slugify(`${brand} ${name}`)]]];
    statements.push(
      [`insert into watch_images (watch_id, image_id, position)
          select ${own}, t.image, t.position::int - 1 from unnest(${n(1)}::text[]) with ordinality as t(image, position)`, also([images])],
      [`insert into collection_watches (collection_id, watch_id)
          select c.id, ${own} from collections c where c.id = any(${n(1)}::int[])`, also([ids(f, "collections")])],
    );
    const [saved] = await transaction(statements);
    return `/admin?saved=${id ?? saved[0].id}`;
  });
}

export async function setWatchFlag(id: number, change: "feature" | "unfeature" | "in_shop" | "sold" | "hidden") {
  await requireAdmin();
  if (change === "feature" || change === "unfeature")
    await query("update watches set featured = $1 where id = $2", [change === "feature", id]);
  else if (change === "sold" || change === "hidden")
    await query("update watches set status = $1, order_days = null where id = $2", [change, id]);
  else if (change === "in_shop") {
    const rows = await query(
      "update watches set status = 'in_shop', order_days = null where id = $1 and warranty <> '' and bill returning id",
      [id],
    );
    if (!rows.length) redirect(`/admin/watches/${id}?missing=1`);
  }
  revalidatePath("/", "layout");
}

export async function deleteWatch(id: number) {
  await requireAdmin();
  await query("delete from watches where id = $1", [id]);
  revalidatePath("/", "layout");
  redirect("/admin?deleted=1");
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
  revalidatePath("/", "layout");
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
  revalidatePath("/", "layout");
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
