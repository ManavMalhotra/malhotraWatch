import type { Metadata } from "next";
import { CollectionList } from "@/components/collection-list";
import { loadShop } from "@/lib/data";

export const metadata: Metadata = { title: "Collections" };

export default async function Collections() {
  const filled = (await loadShop()).shownCollections.filter((c) => c.total > 0);
  return (
    <div className="section page">
      <h1>Collections</h1>
      {filled.length ? <CollectionList collections={filled} /> : <p className="empty">No collections yet.</p>}
    </div>
  );
}
