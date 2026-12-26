import { bucket, photoKey } from "@/lib/storage";

/** Only while developing with the live database: the address of the live shop, which has the photos. See vite.config.ts. */
declare const __PHOTOS_FROM__: string;

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{32}(-s|-p)?$/.test(id)) return new Response("Not found", { status: 404 });
  // Older photos have no copy for link previews, so the next best one is sent.
  const name = id.slice(0, 32);
  const tries = id.endsWith("-p") ? [id, `${name}-s`, name] : id === name ? [id] : [id, name];
  let photo = null;
  for (const key of tries) if ((photo = await bucket().get(photoKey(key)))) break;
  if (!photo && __PHOTOS_FROM__) return Response.redirect(`${__PHOTOS_FROM__}/img/${id}`, 302);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.body, {
    headers: {
      "Content-Type": "image/jpeg",
      // A photo never changes under the same address, so phones keep it.
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: photo.httpEtag,
    },
  });
}
