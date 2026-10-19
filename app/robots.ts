import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/share/site-url";

/** Public pages may be indexed; individual reports (they contain a wallet address) and the API proxy are kept out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/analysis/", "/api/"] },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  };
}
