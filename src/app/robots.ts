import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/pricing";

/** Every search engine and AI crawler may read the shop. Only the admin is closed. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/"] }, sitemap: `${siteUrl()}/sitemap.xml` };
}
