import type { MetadataRoute } from "next";
import { serviceSlugs, siteConfig } from "../src/data/site-data";
import { getAllPosts } from "../src/lib/blog";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteConfig.domain;
  const routes = ["", "/work", "/about", "/contact", "/faq", "/terms", "/privacy", "/blog", "/tools/bg-remover", "/tools/voice-generator",
    ...Object.values(serviceSlugs).map((s) => `/services/${s}`),
    ...getAllPosts().map((p) => `/blog/${p.slug}`)];
  return routes.map((r) => ({
    url: `${base}${r}`,
    changeFrequency: r === "" ? "weekly" : "monthly",
    priority: r === "" ? 1 : r.startsWith("/services") ? 0.9 : 0.7,
  }));
}
