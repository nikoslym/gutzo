import type { MetadataRoute } from "next";
import { GUTZO_SITE_URL } from "@/lib/brand/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/day", "/play/", "/practice/session", "/stats"],
    },
    sitemap: `${GUTZO_SITE_URL}/sitemap.xml`,
  };
}
