import { loadShop } from "@/lib/data";
import { availability, isSample, rupees, siteUrl } from "@/lib/pricing";

export const revalidate = 3600;

/** The shop on one plain page, for AI assistants that look for it (llmstxt.org). */
export async function GET() {
  const { settings: s, visible } = await loadShop();
  const site = siteUrl();
  const watches = visible.filter((w) => !isSample(w.slug) && w.status !== "sold");
  const body = [
    `# ${s.shopName}`,
    "> A watch shop in Bhajanpura, Delhi. All watches are new. Buyers see them here, ask on WhatsApp, and can try them on in the shop. Nothing is paid on this website.",
    [
      `- Address: ${s.address}`, `- Hours: ${s.hours}`, `- Phone and WhatsApp: ${s.phone}`,
      s.delivery && `- Delivery: ${s.delivery}`, s.payment && `- Payment: ${s.payment}`, s.returns && `- Returns: ${s.returns}`,
    ].filter(Boolean).join("\n"),
    `## Pages\n\n- [All watches](${site}/watches): prices and stock\n- [Visit us](${site}/visit): directions, hours, payment, delivery and returns`,
    `## Watches for sale\n\n${watches.length
      ? watches.map((w) => `- [${w.brand} ${w.name}](${site}/watch/${w.slug}): ${[w.reference && `model ${w.reference}`, rupees(w.price), availability(w.status, w.orderDays).toLowerCase(), w.warranty && `warranty: ${w.warranty}`].filter(Boolean).join(", ")}`).join("\n")
      : "No watches are listed yet. Ask the shop on WhatsApp."}`,
  ].join("\n\n");
  return new Response(`${body}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
