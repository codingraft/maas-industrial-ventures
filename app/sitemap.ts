import type { MetadataRoute } from "next";
import { getAllSettings, getProjects, getBlogPosts, defaultProjects, defaultBlogs } from "@/lib/db";
import { normalizeCanonicalUrl, DEFAULT_CANONICAL_ORIGIN } from "@/lib/seo";

export const dynamic = "force-dynamic";

function parseSafeDate(raw?: string): Date | undefined {
  if (!raw) return undefined;
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [settingsRes, projectsRes, postsRes] = await Promise.allSettled([
    getAllSettings(),
    getProjects(true),
    getBlogPosts(true),
  ]);

  const base =
    settingsRes.status === "fulfilled"
      ? normalizeCanonicalUrl(settingsRes.value.seo?.canonicalUrl)
      : DEFAULT_CANONICAL_ORIGIN;
  const projects =
    projectsRes.status === "fulfilled" ? projectsRes.value : defaultProjects;
  const posts =
    postsRes.status === "fulfilled" ? postsRes.value : defaultBlogs;

  const coreEntries: MetadataRoute.Sitemap = [
    { url: new URL("/", `${base}/`).href, changeFrequency: "weekly", priority: 1.0 },
    { url: new URL("/projects", `${base}/`).href, changeFrequency: "weekly", priority: 0.9 },
    { url: new URL("/about", `${base}/`).href, changeFrequency: "monthly", priority: 0.8 },
    { url: new URL("/gallery", `${base}/`).href, changeFrequency: "monthly", priority: 0.8 },
    { url: new URL("/blog", `${base}/`).href, changeFrequency: "weekly", priority: 0.8 },
    { url: new URL("/contact", `${base}/`).href, changeFrequency: "monthly", priority: 0.8 },
  ];

  const projectEntries: MetadataRoute.Sitemap = projects
    .filter((p) => p.isActive)
    .map((p) => ({
      url: new URL(`/projects/${encodeURIComponent(p.slug)}`, `${base}/`).href,
      changeFrequency: "weekly",
      priority: 0.9,
    }));

  const blogEntries: MetadataRoute.Sitemap = posts
    .filter((p) => p.isPublished)
    .map((p) => {
      const lastModified = parseSafeDate(p.publishedAt);
      return {
        url: new URL(`/blog/${encodeURIComponent(p.slug)}`, `${base}/`).href,
        ...(lastModified ? { lastModified } : {}),
        changeFrequency: "monthly",
        priority: 0.7,
      };
    });

  return [...coreEntries, ...projectEntries, ...blogEntries];
}
