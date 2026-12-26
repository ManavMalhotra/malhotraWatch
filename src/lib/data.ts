import "server-only";
import { cache } from "react";
import { query, transaction, type Row } from "./db";
import { bestPromo, today } from "./pricing";
import type { Collection, Promo, Settings, Watch, WatchStatus } from "./types";

export const DEFAULT_SETTINGS: Settings = {
  shopName: "Malhotra Watch Shop",
  notice: "",
  whatsapp: "917838939739",
  phone: "078389 39739",
  address: "147, Main Market Rd, Block C, Bhajanpura, Shahdara, Delhi 110053",
  hours: "9 AM to 5 PM, all days",
  replyNote: "",
  instagram: "",
  heroTitle: "A good watch, from people you can visit.",
  heroText:
    "Choose a watch here, then talk to us on WhatsApp. If it is in the shop, come to Bhajanpura and try it on first.",
  about: "",
  payment: "",
  delivery: "We deliver within Delhi. You can also collect from the shop.",
  returns: "",
  grievance: "",
  shopPhotos: "",
};

export const shopPhotos = (s: Settings) => s.shopPhotos.split(",").filter(Boolean);

/** Answers buyers look for that only the family can give. The admin asks for them until they are filled in. */
export const missingAnswers = (s: Settings) =>
  ([["shopPhotos", "photos of the shop"], ["payment", "how to pay"], ["returns", "returns"], ["grievance", "who handles complaints"]] as const)
    .filter(([key]) => !s[key].trim())
    .map(([, label]) => label);

const toPromo = (r: Row, slugs: Map<number, string>): Promo => ({
  id: r.id,
  title: r.title,
  body: r.body,
  percent: r.percent,
  collectionId: r.collection_id,
  collectionSlug: slugs.get(r.collection_id) ?? null,
  imageId: r.image_id,
  startsOn: r.starts_on,
  endsOn: r.ends_on,
  active: r.active,
});

const isLive = (p: Promo, day: string) => p.active && p.startsOn <= day && p.endsOn >= day;

/** Everything a page needs, in one round trip. `cache` keeps it to one per page. */
export const loadShop = cache(async () => {
  const [settingRows, watchRows, collectionRows, promoRows] = await transaction([
    ["select key, value from settings"],
    [`select w.*,
        coalesce((select json_agg(image_id order by position) from watch_images where watch_id = w.id), '[]') as image_ids,
        coalesce((select json_agg(kind order by position) from watch_images where watch_id = w.id), '[]') as kinds,
        coalesce((select i.frame from watch_images wi join images i on i.id = wi.image_id where wi.watch_id = w.id order by wi.position limit 1), '') as frame,
        coalesce((select json_agg(collection_id) from collection_watches where watch_id = w.id), '[]') as collection_ids
      from watches w where w.deleted_at is null order by w.status = 'sold', w.featured desc, w.id desc`],
    ["select * from collections order by id desc"],
    ["select * from promos order by ends_on desc, id desc"],
  ]);

  const saved = Object.fromEntries(settingRows.map((r) => [r.key, r.value]));
  const settings: Settings = { ...DEFAULT_SETTINGS, ...saved };
  const slugs = new Map<number, string>(collectionRows.filter((c) => c.visible).map((c) => [c.id, c.slug]));
  const promos = promoRows.map((r) => toPromo(r, slugs));
  const day = today();
  const livePromos = promos.filter((p) => isLive(p, day)).sort((a, b) => b.percent - a.percent || b.id - a.id);

  const watches: Watch[] = watchRows.map((r) => {
    const promo = bestPromo(livePromos, r.collection_ids);
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      brand: r.brand,
      reference: r.reference,
      gender: r.gender,
      basePrice: r.price,
      price: promo ? Math.round((r.price * (100 - promo.percent)) / 100) : r.price,
      mrp: r.mrp,
      promoTitle: promo?.title ?? null,
      warranty: r.warranty,
      bill: r.bill,
      description: r.description,
      specs: r.specs,
      status: r.status as WatchStatus,
      orderDays: r.order_days,
      featured: r.featured,
      images: r.image_ids,
      kinds: r.kinds,
      frame: r.frame,
      video: r.video,
      collectionIds: r.collection_ids,
      pieces: r.pieces,
      cost: r.cost,
    };
  });

  const visible = watches.filter((w) => w.status !== "hidden");
  const collections: Collection[] = collectionRows.map((c) => {
    const inside = visible.filter((w) => w.collectionIds.includes(c.id));
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      description: c.description,
      imageId: c.image_id,
      cover: c.image_id ?? inside.find((w) => w.images.length)?.images[0] ?? null,
      visible: c.visible,
      total: inside.length,
    };
  });

  return {
    settings,
    watches,
    visible,
    collections,
    shownCollections: collections.filter((c) => c.visible),
    promos,
    livePromos,
  };
});

export const getSettings = async () => (await loadShop()).settings;

export const getWatch = async (slug: string) => (await loadShop()).visible.find((w) => w.slug === slug);

export const getBrands = async () => [...new Set((await loadShop()).visible.map((w) => w.brand))].sort();

/** Warranty texts already in use, most used first, so they are tapped and not typed again. */
export async function getWarranties() {
  const used = new Map<string, number>();
  for (const w of (await loadShop()).watches) if (w.warranty) used.set(w.warranty, (used.get(w.warranty) ?? 0) + 1);
  return [...used].sort((a, b) => b[1] - a[1]).map(([text]) => text).slice(0, 4);
}

/** A single setting that is not part of the public shop details. */
export async function getRaw(key: string) {
  const rows = await query("select value from settings where key = $1", [key]);
  return (rows[0]?.value as string | undefined) ?? null;
}

export async function setRaw(key: string, value: string) {
  await query(
    "insert into settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value",
    [key, value],
  );
}
