import { isAdmin } from "@/lib/auth";
import { loadShop } from "@/lib/data";
import { availability, today } from "@/lib/pricing";
import { allSales } from "@/lib/sales";

export const dynamic = "force-dynamic";

/** Text that starts like a formula is quoted, so a spreadsheet never runs it. */
const cell = (value: unknown) => {
  const text = String(value ?? "");
  const safe = typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};
const sheet = (rows: unknown[][]) => `\ufeff${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;

/** The stock or the sales as a file for Excel or Google Sheets. */
export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("Please log in.", { status: 401 });
  const sales = new URL(request.url).searchParams.get("what") === "sales";
  const rows = sales
    ? [["Date", "Watch", "Sold for", "You paid", "Came from", "Note"],
        ...(await allSales()).map((s) => [s.sold_on, s.title, s.price, s.cost, s.source, s.note])]
    : [["Number", "Brand", "Name", "Model number", "Price", "Price today", "MRP", "You paid", "Pieces", "Status", "Warranty", "Shop bill", "Photos", "Details"],
        ...(await loadShop()).watches.map((w) => [w.id, w.brand, w.name, w.reference, w.basePrice, w.price, w.mrp, w.cost, w.pieces,
          w.status === "hidden" ? "Hidden" : availability(w.status, w.orderDays), w.warranty, w.bill ? "Yes" : "No", w.images.length, w.specs])];
  return new Response(sheet(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${sales ? "sales" : "watches"}-${today()}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
