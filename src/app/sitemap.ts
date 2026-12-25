import type { MetadataRoute } from "next";
import { loadShop } from "@/lib/data";
import { siteUrl } from "@/lib/pricing";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { visible, shownCollections } = await loadShop();
  return [
    "", "/watches", "/collections", "/visit",
    ...visible.map((w) => `/watch/${w.slug}`), ...shownCollections.map((c) => `/collections/${c.slug}`),
  ].map((path) => ({ url: siteUrl() + path }));
}
