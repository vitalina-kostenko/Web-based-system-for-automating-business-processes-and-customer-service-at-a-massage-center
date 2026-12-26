import type { MetadataRoute } from "next";
import { isIndexable, siteUrl } from "@/shared/services/seo/site-url.util";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) return { rules: { userAgent: "*", disallow: "/" } };

  return {
    rules: { userAgent: "*", allow: ["/", "/api/masters/"], disallow: ["/api/", "/dashboard"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
