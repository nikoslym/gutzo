import type { MetadataRoute } from "next";
import { GUTZO_SITE_URL } from "@/lib/brand/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: GUTZO_SITE_URL,
      lastModified: new Date("2026-12-21"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${GUTZO_SITE_URL}/practice`,
      lastModified: new Date("2026-12-21"),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${GUTZO_SITE_URL}/privacy`,
      lastModified: new Date("2026-12-22"),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
