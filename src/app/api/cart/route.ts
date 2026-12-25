import { cleanIds, pick, saveCart } from "@/lib/carts";
import { loadShop } from "@/lib/data";
import { allow } from "@/lib/limits";
import { cartMessage, cleanRef, siteUrl, whatsappLink, withRef } from "@/lib/pricing";
import { sameOrigin, visitorKey } from "@/lib/request";
import { count } from "@/lib/stats";

export const dynamic = "force-dynamic";
const fresh = { headers: { "Cache-Control": "no-store" } };

/** Today's price and stock for what is in the browser's cart. */
export async function GET(request: Request) {
  const ids = cleanIds(new URL(request.url).searchParams.get("ids")?.split(","));
  const { visible } = await loadShop();
  return Response.json({ items: pick(visible, ids) }, fresh);
}

/** Saves a list when it is sent on WhatsApp or shared, and returns its private link. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response("Forbidden", { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 2_000) return new Response("Too large", { status: 413 });
  const body = (await request.json().catch(() => null)) as { ids?: unknown; ref?: unknown; share?: unknown } | null;
  if (!body) return new Response("Bad request", { status: 400 });

  // Per visitor, and a ceiling for everyone together, so nobody can fill the database.
  if (!(await allow(`cart:${visitorKey(request.headers)}`, 10, 10 * 60)) || !(await allow("cart:all", 500, 86_400)))
    return Response.json({ error: "Too many tries. Please message us on WhatsApp." }, { status: 429 });

  const { visible, settings } = await loadShop();
  const share = body.share === true;
  const items = pick(visible, cleanIds(body.ids))
    .filter((w) => share || w.status !== "sold")
    .map(({ id, brand, name, reference, price }) => ({ id, brand, name, reference, price }));
  if (!items.length) return Response.json({ error: "These watches are no longer available." }, { status: 409 });

  const ref = cleanRef(body.ref);
  const code = await saveCart(items, ref, !share);
  const url = `${siteUrl()}/c/${code}`;
  if (!share) await count("wa", "cart");
  return Response.json(
    { url, whatsapp: whatsappLink(settings.whatsapp, withRef(cartMessage(settings.shopName, items, url), ref)) },
    fresh,
  );
}
