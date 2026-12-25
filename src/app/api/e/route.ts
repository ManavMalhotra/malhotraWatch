import { allow } from "@/lib/limits";
import { cleanRef } from "@/lib/pricing";
import { sameOrigin, visitorKey } from "@/lib/request";
import { count, KINDS, type Kind } from "@/lib/stats";

export const dynamic = "force-dynamic";
const done = () => new Response(null, { status: 204 });

/** Counts, without names: cart adds, WhatsApp taps, searches that found nothing, and link codes. */
export async function POST(request: Request) {
  if (!sameOrigin(request) || Number(request.headers.get("content-length") ?? 0) > 500) return done();
  const body = (await request.json().catch(() => null)) as { k?: string; v?: unknown } | null;
  const kind = KINDS.find((k) => k === body?.k) as Kind | undefined;
  if (!kind) return done();

  const raw = String(body!.v ?? "");
  const key = kind === "add" || kind === "wa" ? (/^(\d{1,9}|cart|help)$/.test(raw) ? raw : "")
    : kind === "ref" ? cleanRef(raw)
    : raw.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60);
  if (!key) return done();

  // Typed words could be anything, so they have a tighter daily ceiling.
  const typed = kind === "miss" || kind === "wanted";
  if (!(await allow(`e:${visitorKey(request.headers)}`, 40, 10 * 60))) return done();
  if (typed && !(await allow("e:typed", 300, 86_400))) return done();
  await count(kind, key);
  return done();
}
