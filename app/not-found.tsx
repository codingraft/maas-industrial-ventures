import Image from "next/image";
import Link from "next/link";
import { getAllSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function NotFound() {
  let logoSrc = "/images/maas-logo-white.svg";
  let title = "Page Not Found";
  let description =
    "The page or project link you opened may have moved or is no longer available. Explore our active industrial developments or return to the homepage.";

  try {
    const settings = await getAllSettings();
    const rawLogo = (settings.media?.logo || "").trim();
    if (rawLogo && !rawLogo.endsWith(".jpg") && !rawLogo.endsWith(".jpeg")) {
      logoSrc = rawLogo;
    }
    if (settings.seo?.notFoundTitle?.trim()) {
      title = settings.seo.notFoundTitle.trim();
    }
    if (settings.seo?.notFoundDescription?.trim()) {
      description = settings.seo.notFoundDescription.trim();
    }
  } catch {
    // Fallback cleanly if database is unavailable
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "var(--obsidian)",
        color: "var(--surface-subtle)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        fontFamily:
          "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        textAlign: "center",
      }}
    >
      <Link href="/" aria-label="MAAS Industrial Ventures Home" style={{ marginBottom: "32px" }}>
        <Image
          src={logoSrc}
          alt="MAAS Industrial Ventures"
          width={220}
          height={52}
          priority
          unoptimized={logoSrc.endsWith(".svg") || logoSrc.startsWith("data:")}
          style={{ width: "auto", height: "42px", objectFit: "contain" }}
        />
      </Link>

      <div
        style={{
          maxWidth: "520px",
          width: "100%",
          background: "color-mix(in srgb, var(--obsidian-card) 82%, transparent)",
          border: "1px solid color-mix(in srgb, var(--gold) 28%, transparent)",
          borderRadius: "16px",
          padding: "40px 32px",
          boxShadow: "0 24px 60px color-mix(in srgb, var(--shadow) 50%, transparent)",
        }}
      >
        <div
          style={{
            fontFamily: "var(--serif, Georgia, serif)",
            fontSize: "56px",
            lineHeight: 1,
            fontWeight: 500,
            color: "var(--gold-light)",
            marginBottom: "14px",
            letterSpacing: "-0.03em",
          }}
        >
          404
        </div>
        <h1
          style={{
            fontFamily: "var(--serif, Georgia, serif)",
            fontSize: "24px",
            fontWeight: 500,
            margin: "0 0 10px",
            color: "var(--white)",
          }}
        >
          {title}
        </h1>
        <p
          style={{
            fontSize: "14px",
            color: "var(--on-dark-muted)",
            lineHeight: 1.6,
            margin: "0 0 28px",
          }}
        >
          {description}
        </p>

        <div
          style={{
            display: "flex",
            gap: "12px",
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          <Link
            href="/"
            style={{
              background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
              color: "var(--obsidian)",
              padding: "11px 22px",
              borderRadius: "7px",
              fontWeight: 700,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            Back to Home
          </Link>
          <Link
            href="/projects"
            style={{
              background: "transparent",
              color: "var(--white)",
              border: "1px solid color-mix(in srgb, var(--white) 28%, transparent)",
              padding: "11px 22px",
              borderRadius: "7px",
              fontWeight: 600,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            Active Projects
          </Link>
          <Link
            href="/contact"
            style={{
              background: "transparent",
              color: "var(--gold-light)",
              border: "1px solid color-mix(in srgb, var(--gold) 38%, transparent)",
              padding: "11px 22px",
              borderRadius: "7px",
              fontWeight: 600,
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            Contact Advisory
          </Link>
        </div>
      </div>
    </main>
  );
}
