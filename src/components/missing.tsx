import Link from "next/link";
import { getSettings } from "@/lib/data";
import { WhatsAppButton } from "./buttons";

/** An address that leads nowhere, often a watch that was taken down. The way to ask is right there. */
export async function Missing() {
  const s = await getSettings();
  return (
    <div className="page narrow">
      <h1>We can’t find that page</h1>
      <p>The watch may have been removed. We may still be able to get it, so ask us.</p>
      <div className="actions">
        <WhatsAppButton number={s.whatsapp} message={`Hi ${s.shopName}, I was looking for a watch that is no longer on your website.`} counts="help">Ask on WhatsApp</WhatsAppButton>
        <Link className="button button-quiet" href="/watches">See all watches</Link>
      </div>
    </div>
  );
}
