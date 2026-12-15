import type { MetadataRoute } from "next";
import { siteConfig } from "../src/data/site-data";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteConfig.domain}/sitemap.xml`,
  };
}
