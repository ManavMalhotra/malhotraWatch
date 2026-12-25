import "server-only";
import { createHash } from "node:crypto";

/** Browsers send Origin on every POST. A different site's Origin is refused. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === (request.headers.get("host") ?? new URL(request.url).host);
  } catch {
    return false;
  }
}

/** A scrambled form of the visitor's address, used only to limit repeated requests. */
export function visitorKey(headers: Headers) {
  const ip = headers.get("cf-connecting-ip") ?? "local";
  return createHash("sha256").update(`${process.env.SESSION_SECRET}:${ip}`).digest("hex").slice(0, 24);
}
