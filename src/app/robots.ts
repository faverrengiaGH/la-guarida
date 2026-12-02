import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  const allowPublic = ["/", "/tienda", "/llms.txt"];
  const disallowPrivate = ["/admin", "/api/"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: allowPublic,
        disallow: disallowPrivate,
      },
      {
        userAgent: [
          "OAI-SearchBot",
          "ChatGPT-User",
          "GPTBot",
          "PerplexityBot",
          "ClaudeBot",
          "anthropic-ai",
          "Googlebot",
          "Google-Extended",
          "Bingbot",
          "Applebot",
        ],
        allow: allowPublic,
        disallow: disallowPrivate,
      },
    ],
    sitemap: `${SITE_CONFIG.siteUrl}/sitemap.xml`,
    host: SITE_CONFIG.siteUrl,
  };
}
