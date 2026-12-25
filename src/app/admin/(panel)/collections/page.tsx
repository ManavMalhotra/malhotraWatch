import Link from "next/link";
import { Done } from "@/components/done";
import { PlusIcon } from "@/components/icons";
import { requireAdmin } from "@/lib/auth";
import { loadShop } from "@/lib/data";

export default async function AdminCollections({ searchParams }: { searchParams: Promise<{ saved?: string; deleted?: string }> }) {
  await requireAdmin();
  const { collections } = await loadShop();
  return (
    <>
      <div className="admin-head"><h1>Collections</h1><Link className="button" href="/admin/collections/new"><PlusIcon />Add collection</Link></div>
      <Done {...await searchParams} />
      {!collections.length && <p className="empty">Group watches together, such as “Wedding gifts” or “Under ₹5,000”.</p>}
      <ul className="rows">
        {collections.map((c) => (
          <li key={c.id}>
            <Link className="row-main" href={`/admin/collections/${c.id}`}>
              <span className="row-photo">{c.cover && <img src={`/img/${c.cover}-s`} alt="" />}</span>
              <span><b>{c.title}</b><span className="muted">{c.total} {c.total === 1 ? "watch" : "watches"}</span>
                <span className={`status status-${c.visible ? "available" : "hidden"}`}>{c.visible ? "On website" : "Hidden"}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
