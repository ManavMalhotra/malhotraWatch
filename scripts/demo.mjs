// Adds or removes sample watches, to see how the website looks with stock in it.
//   npm run demo:add          this computer (keep `npm run dev` running)
//   npm run demo:add:live     the live shop. Every page then says that these are samples.
// Removing takes away only what this script added, never real stock. The admin deletes the unused photos a day later, when something is saved.
import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { neon, neonConfig } from "@neondatabase/serverless";

const [what, where] = process.argv.slice(2);
const live = where === "live";
const database = new URL(process.env.DATABASE_URL ?? "http://not-set");
const site = new URL(process.env.SITE_URL ?? "http://localhost:3001");
const local = (url) => ["127.0.0.1", "localhost"].includes(url.hostname);
if (live ? local(database) || local(site) : !local(database) || !local(site))
  throw new Error("The database and the website in the settings file do not match the place you asked for.");
if (!live) neonConfig.fetchEndpoint = (host, port) => `http://${host}:${port}/sql`;
const sql = neon(database.href);
const query = (text, params) => sql.query(text, params);

const DEMO = "slug like 'demo-%'";
const NOTICE = "Sample watches to test the website. Not for sale.";
await sql.transaction([
  query("delete from promos where title like 'Sample%'"),
  query(`delete from collections where ${DEMO}`),
  query(`delete from watches where ${DEMO}`),
  query("update settings set value = '' where key = 'notice' and value = $1", [NOTICE]),
]);

// Requests to the running site are signed the same way as an admin login.
const expires = String(Date.now() + 1_200_000);
const signature = createHmac("sha256", process.env.SESSION_SECRET).update(`${expires}.${process.env.ADMIN_PASSWORD}`).digest("hex");
const post = (path, body) => fetch(new URL(path, site), {
  method: "POST",
  body,
  headers: { "Content-Type": "image/jpeg", Cookie: `mw_admin=${expires}.${signature}` },
});

const file = (name) => new URL(`./sample-photos/${name}.jpg`, import.meta.url);
async function send(name, search = "") {
  const response = await post(`/api/admin/images${search}`, readFileSync(file(name)));
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? `The website answered ${response.status}.`);
  return result.id;
}

/** Sends the three copies of one picture, as the admin form does. */
async function upload(name) {
  const id = await send(name);
  await send(`${name}-s`, `?small=${id}`);
  if (existsSync(file(`${name}-p`))) await send(`${name}-p`, `?preview=${id}`);
  return id;
}

// Pages are stored once built, so tell the site that the database changed.
const refresh = () => post("/api/admin/refresh")
  .then((r) => r.ok || console.warn("Could not refresh the pages. They update within an hour."))
  .catch(() => console.warn("The site is not running, so its pages were not refreshed."));

async function addSamples() {
  const collection = async (slug, title) =>
    (await query("insert into collections (slug, title, description) values ($1, $2, 'Sample collection.') returning id", [slug, title]))[0].id;
  const automatic = await collection("demo-automatic", "Automatic watches");
  const everyday = await collection("demo-everyday", "For every day");

  const rows = JSON.parse(readFileSync(new URL("./samples.json", import.meta.url), "utf8"));
  // The newest watch is listed first, so the list is added from its end.
  for (const [i, w] of [...rows.entries()].reverse()) {
    const [{ id }] = await query(
      `insert into watches (slug, name, brand, reference, gender, price, mrp, warranty, bill, description, specs, status, order_days, pieces, featured)
       values ($1,$2,$3,$4,$5,$6,$7,$8,true,$9,$10,$11,$12,$13,$14) returning id`,
      [`demo-${w.key}`, w.name, w.brand, w.reference, w.gender, w.price, w.mrp, w.warranty ?? "sample only, not for sale", w.about, w.specs, w.status, w.orderDays,
        w.status === "in_shop" ? 1 : 0, i < 1],
    );
    for (const [position, [name, kind]] of w.photos.entries()) {
      const image = await upload(name);
      await query("insert into watch_images (watch_id, image_id, position, kind) values ($1, $2, $3, $4)", [id, image, position, kind]);
      if (!position) await query("update images set frame = $1 where id = $2", [w.frame, image]);
    }
    if (w.film) {
      const film = await upload(`${w.film}-still`);
      const sent = await fetch(new URL(`/api/admin/video?id=${film}`, site), {
        method: "POST", body: readFileSync(new URL(`./sample-photos/${w.film}.mp4`, import.meta.url)),
        headers: { "Content-Type": "video/mp4", Cookie: `mw_admin=${expires}.${signature}` },
      });
      if (!sent.ok) throw new Error(`The website did not take the video (${sent.status}).`);
      await query("update watches set video = $1 where id = $2", [film, id]);
    }
    await query("insert into collection_watches (collection_id, watch_id) values ($1, $2)", [/automatic|hand-wound/i.test(w.specs) ? automatic : everyday, id]);
  }
  const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  await query(
    "insert into promos (title, body, percent, collection_id, starts_on, ends_on) values ('Sample offer', 'This is how an offer looks.', 5, $1, $2, $3)",
    [everyday, day(-1), day(14)],
  );
  // The shop's own notice stays if there is one.
  await query("insert into settings (key, value) values ('notice', $1) on conflict (key) do update set value = excluded.value where settings.value = ''", [NOTICE]);
  return rows.length;
}

// No process.exit(): on Windows it can crash Node while a request is still closing.
const added = what === "add" ? await addSamples() : 0;
await refresh();
console.log(added ? `Added ${added} sample watches. Remove them with: npm run demo:remove${live ? ":live" : ""}` : "Sample watches removed.");
