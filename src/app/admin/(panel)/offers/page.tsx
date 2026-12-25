import Link from "next/link";
import { Done } from "@/components/done";
import { PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { loadShop } from "@/lib/data";
import { formatDate, today } from "@/lib/pricing";
import type { Promo } from "@/lib/types";

function state(p: Promo): [string, string] {
  const now = today();
  if (!p.active) return ["Off", "hidden"];
  if (p.startsOn > now) return [`Starts ${formatDate(p.startsOn)}`, "hidden"];
  if (p.endsOn < now) return ["Ended", "sold"];
  return [`Running until ${formatDate(p.endsOn)}`, "available"];
}

export default async function AdminOffers({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  await requireAdmin();
  const { promos } = await loadShop();
  return (
    <>
      <div className="admin-head"><h1>Offers</h1><Link className="button" href="/admin/offers/new"><PlusIcon />Add offer</Link></div>
      <Done {...await searchParams} />
      {!promos.length && <p className="empty">Offers start and stop by themselves on the dates you choose.</p>}
      <ul className="rows">
        {promos.map((p) => {
          const [label, tone] = state(p);
          return (
            <li key={p.id}><Link className="row-main" href={`/admin/offers/${p.id}`}>
              <span><b>{p.title}</b><span className="muted">{p.percent ? `${p.percent}% off` : "Announcement only"}</span>
                <span className={`status status-${tone}`}>{label}</span></span>
            </Link></li>
          );
        })}
      </ul>
    </>
  );
}
