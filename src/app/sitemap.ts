import type { MetadataRoute } from "next";
import { loadShop } from "@/lib/data";
import { isSample, siteUrl } from "@/lib/pricing";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { visible, shownCollections } = await loadShop();
  return [
    "", "/watches", "/collections", "/visit",
    ...visible.filter((w) => !isSample(w.slug)).map((w) => `/watch/${w.slug}`), ...shownCollections.filter((c) => !isSample(c.slug)).map((c) => `/collections/${c.slug}`),
  ].map((path) => ({ url: siteUrl() + path }));
}
