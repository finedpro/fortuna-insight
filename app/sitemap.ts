import type { MetadataRoute } from "next";
import { ROUTES } from "@/lib/constants";
import { getSiteUrl } from "@/lib/share/site-url";

const PUBLIC_ROUTES = [ROUTES.home, ROUTES.dashboard, ROUTES.markets, ROUTES.trust, ROUTES.privacy];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  return PUBLIC_ROUTES.map((path) => ({ url: `${base}${path === "/" ? "" : path}` }));
}
