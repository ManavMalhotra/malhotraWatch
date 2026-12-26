import type { MetadataRoute } from "next";
import { loadShop } from "@/lib/data";
import { isSample, siteUrl } from "@/lib/pricing";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { visible, shownCollections } = await loadShop();
  const site = siteUrl();
  const collections = shownCollections.filter((c) => !isSample(c.slug) && c.total > 0);
  return [
    ...["/", "/watches", "/visit", ...(collections.length ? ["/collections"] : []), ...collections.map((c) => `/collections/${c.slug}`)]
      .map((path) => ({ url: site + path })),
    // Photos are listed too: many people look for a watch in Google Images.
    ...visible.filter((w) => !isSample(w.slug)).map((w) => ({ url: `${site}/watch/${w.slug}`, images: w.images.map((id) => `${site}/img/${id}`) })),
  ];
}
