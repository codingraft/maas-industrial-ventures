import type { MetadataRoute } from "next";
import { getAllSettings } from "@/lib/db";
import { DEFAULT_CANONICAL_ORIGIN, normalizeCanonicalUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  let baseUrl = DEFAULT_CANONICAL_ORIGIN;
  let allowIndex = true;
  try {
    const settings = await getAllSettings();
    baseUrl = normalizeCanonicalUrl(settings.seo?.canonicalUrl);
    if (settings.seo?.robotsIndex !== undefined) {
      allowIndex = settings.seo.robotsIndex;
    }
  } catch {
    // fallback if db is initializing
  }

  return {
    rules: {
      userAgent: "*",
      allow: allowIndex ? "/" : undefined,
      disallow: allowIndex ? ["/admin", "/api/"] : "/",
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
