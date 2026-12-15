import type { MetadataRoute } from "next";
import { getAllSettings, getProjects, getBlogPosts, defaultProjects, defaultBlogs } from "@/lib/db";
import { normalizeCanonicalUrl, DEFAULT_CANONICAL_ORIGIN } from "@/lib/seo";

export const dynamic = "force-dynamic";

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

  const paths = [
    "/",
    "/about",
    "/projects",
    "/gallery",
    "/blog",
    "/contact",
    ...projects
      .filter((p) => p.isActive)
      .map((p) => "/projects/" + encodeURIComponent(p.slug)),
    ...posts
      .filter((p) => p.isPublished)
      .map((p) => "/blog/" + encodeURIComponent(p.slug)),
  ];

  return paths.map((path) => ({ url: new URL(path, `${base}/`).href }));
}
