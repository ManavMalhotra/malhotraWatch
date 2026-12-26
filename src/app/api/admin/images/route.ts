import { randomBytes } from "node:crypto";
import { isAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { sameOrigin } from "@/lib/request";
import { bucket, photoKey } from "@/lib/storage";

/** The large copy is for the watch page, the small one for lists. */
const MAX = { large: 3_000_000, small: 600_000 };

export async function POST(request: Request) {
  if (!sameOrigin(request) || !(await isAdmin())) return Response.json({ error: "Please log in again." }, { status: 401 });
  const asked = new URL(request.url).searchParams;
  // "preview" is the copy WhatsApp and iMessage show when a link is shared.
  const preview = asked.get("preview");
  const smallOf = asked.get("small") ?? preview;
  if (smallOf !== null && !/^[a-f0-9]{32}$/.test(smallOf)) return Response.json({ error: "This photo could not be used." }, { status: 400 });
  const max = smallOf ? MAX.small : MAX.large;
  if (Number(request.headers.get("content-length") ?? 0) > max)
    return Response.json({ error: "Photo is too large." }, { status: 413 });
  const data = new Uint8Array(await request.arrayBuffer());
  // The browser always converts to JPEG first, so anything else is not from our form.
  if (data.length > max || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff)
    return Response.json({ error: "This photo could not be used." }, { status: 400 });

  const id = smallOf ?? randomBytes(16).toString("hex");
  if (smallOf && !(await query("select 1 from images where id = $1", [smallOf])).length)
    return Response.json({ error: "This photo could not be used." }, { status: 400 });
  if (!smallOf) await query("insert into images (id) values ($1)", [id]);
  await bucket().put(photoKey(smallOf ? `${id}${preview ? "-p" : "-s"}` : id), data, { httpMetadata: { contentType: "image/jpeg" } });
  return Response.json({ id });
}
