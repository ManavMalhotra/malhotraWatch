import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WatchGrid } from "@/components/watch-card";
import { loadShop } from "@/lib/data";
import { isSample, summarise } from "@/lib/pricing";

export const revalidate = 3600;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };
const find = async (params: Props["params"]) => {
  const { slug } = await params;
  return (await loadShop()).shownCollections.find((c) => c.slug === slug);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await find(params);
  if (!c) return { title: "Collection not found" };
  return {
    title: c.title, description: c.description || undefined, alternates: { canonical: `/collections/${c.slug}` },
    ...(isSample(c.slug) && { robots: { index: false } }),
    openGraph: { title: c.title, images: [c.cover ? `/img/${c.cover}-p` : "/share.jpg"] },
  };
}

export default async function CollectionPage({ params }: Props) {
  const collection = await find(params);
  if (!collection) notFound();
  const watches = (await loadShop()).visible.filter((w) => w.collectionIds.includes(collection.id));
  return (
    <div className="page is-wide">
      <h1>{collection.title}</h1>
      {collection.description && <p className="prose">{collection.description}</p>}
      {watches.length
        ? <WatchGrid watches={watches.map(summarise)} />
        : <p className="empty">No watches in this collection right now.</p>}
    </div>
  );
}
