// Adds or removes sample watches on this computer, to check the pages before real stock is uploaded.
// Keep the site running (`npm run dev`), then `npm run demo:add`. Never runs against the live shop.
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { neon, neonConfig } from "@neondatabase/serverless";

const database = new URL(process.env.DATABASE_URL ?? "http://not-set");
const site = new URL(process.env.SITE_URL ?? "http://localhost:3001");
const local = (url) => ["127.0.0.1", "localhost"].includes(url.hostname);
if (!local(database) || !local(site)) throw new Error("Sample watches are for this computer only, never the live shop.");
neonConfig.fetchEndpoint = (host, port) => `http://${host}:${port}/sql`;
const sql = neon(database.href);
const query = (text, params) => sql.query(text, params);

const DEMO = "slug like 'demo-%'";
await sql.transaction([
  query(`delete from images where id in (select image_id from watch_images where watch_id in (select id from watches where ${DEMO}))`),
  query("delete from promos where title like 'Sample%'"),
  query(`delete from collections where ${DEMO}`),
  query(`delete from watches where ${DEMO}`),
  // The sample shop photo goes too, but never a real one.
  query("delete from images where id = (select value from settings where key = 'demoShopPhoto')"),
  query("update settings set value = '' where key = 'shopPhotos' and value = (select value from settings where key = 'demoShopPhoto')"),
  query("delete from settings where key = 'demoShopPhoto'"),
]);

// Requests to the running site are signed the same way as an admin login.
const expires = String(Date.now() + 600_000);
const signature = createHmac("sha256", process.env.SESSION_SECRET).update(`${expires}.${process.env.ADMIN_PASSWORD}`).digest("hex");
const post = (path, body) => fetch(new URL(path, site), {
  method: "POST",
  body,
  headers: { "Content-Type": "image/jpeg", Cookie: `mw_admin=${expires}.${signature}` },
});

async function send(file, search = "") {
  const response = await post(`/api/admin/images${search}`, readFileSync(new URL(`./demo-photos/${file}`, import.meta.url)));
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result.id;
}

/** Sends the large and the small copy of one picture, as the admin form does. */
async function upload(name) {
  const id = await send(`${name}.jpg`);
  return send(`${name}-s.jpg`, `?small=${id}`);
}

// Pages are stored once built, so tell the site that the database changed.
const refresh = () => post("/api/admin/refresh")
  .then((r) => r.ok || console.warn("Could not refresh the pages. They update within an hour."))
  .catch(() => console.warn("The site is not running. Start it with `npm run dev`."));

async function addSamples() {
  const collection = async (slug, title) =>
    (await query("insert into collections (slug, title, description) values ($1, $2, 'Sample collection.') returning id", [slug, title]))[0].id;
  const gifts = await collection("demo-gifts", "Sample gifts");
  const steel = await collection("demo-steel", "Sample steel watches");

  const rows = JSON.parse(readFileSync(new URL("./demo.json", import.meta.url), "utf8"));
  for (const [i, w] of rows.entries()) {
    const [{ id }] = await query(
      `insert into watches (slug, name, brand, reference, gender, price, mrp, warranty, bill, description, specs, status, order_days, featured)
       values ($1,$2,'Sample',$3,$4,$5,$6,'Sample warranty text',true,$7,$8,$9,$10,$11) returning id`,
      [`demo-${i + 1}`, w.name, `SAMPLE-${i + 1}`, w.gender, w.price, w.mrp, "This is a sample, not a real watch for sale.",
        "Dial size: 40 mm\nStrap: Steel", w.status ?? "in_shop", w.orderDays ?? null, i < 3],
    );
    for (const [position, name] of [`${i + 1}`, ...(w.more ?? [])].entries())
      await query("insert into watch_images (watch_id, image_id, position) values ($1, $2, $3)", [id, await upload(name), position]);
    await query("insert into collection_watches (collection_id, watch_id) values ($1, $2)", [i % 2 ? gifts : steel, id]);
  }

  const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  await query(
    "insert into promos (title, body, percent, collection_id, starts_on, ends_on) values ('Sample offer', 'This is how an offer looks on the home page.', 10, $1, $2, $3)",
    [gifts, day(-1), day(14)],
  );

  const shop = await upload("shop");
  await query("insert into settings (key, value) values ('demoShopPhoto', $1)", [shop]);
  await query("insert into settings (key, value) values ('shopPhotos', $1) on conflict (key) do update set value = excluded.value where settings.value = ''", [shop]);
  return rows.length;
}

// No process.exit(): on Windows it can crash Node while a request is still closing.
const added = process.argv[2] === "add" ? await addSamples() : 0;
await refresh();
console.log(added ? `Added ${added} sample watches. Remove them with: npm run demo:remove` : "Sample watches removed.");
