import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/ui/Arrow";
import { CardSlider } from "@/components/ui/CardSlider";
import { BlogPost } from "@/lib/types";

interface BlogPreviewSectionProps {
  posts?: BlogPost[];
  eyebrow?: string;
  headline?: string;
  description?: string;
}

export function BlogPreviewSection({
  posts,
  eyebrow = "Market Intelligence & Property Updates",
  headline = "Industrial Land Insights & Real Estate Updates.",
  description = "Stay informed with our latest news, Uttar Pradesh MSME policy analysis, and corridor infrastructure updates designed to guide manufacturers and investors.",
}: BlogPreviewSectionProps) {
  const displayPosts = (posts ?? []).slice(0, 6);

  return (
    <section className="blog-section section-pad" id="blog">
      <div className="page-wrap">
        <div className="section-label">
        <span>05</span> / Insights &amp; Market News
      </div>

      <div className="editorial-section-head">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="section-title">{headline}</h2>
        </div>
        <Link href="/blog" className="editorial-view-all">
          View All <Arrow diagonal />
        </Link>
      </div>

      <CardSlider
        ariaLabel="Recent Stories and Insights"
        desktopCols={3}
        tabletCols={2}
        mobileCols={1}
        gap={28}
        className="stories-editorial-slider"
      >
        {displayPosts.map((post) => (
          <article key={post.id} className="story-editorial-card">
            <Link href={`/blog/${post.slug}`} className="story-editorial-media">
              <Image
                src={
                  post.coverImage ||
                  "/images/industrial-hero.webp"
                }
                alt={post.title}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
                className="story-editorial-img"
              />
            </Link>
            <div className="story-editorial-body">
              <span className="story-editorial-meta">
                {post.category}
                {post.publishedAt ? ` · ${post.publishedAt}` : ""}
              </span>
              <h3 className="story-editorial-title">
                <Link href={`/blog/${post.slug}`}>{post.title}</Link>
              </h3>
              <p className="story-editorial-excerpt">{post.excerpt}</p>
              <Link href={`/blog/${post.slug}`} className="story-editorial-link">
                Read More <Arrow />
              </Link>
            </div>
          </article>
        ))}
      </CardSlider>
      </div>
    </section>
  );
}
