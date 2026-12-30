import type { MetadataRoute } from "next";
import { getAllSettings } from "@/lib/db";

export const dynamic = "force-dynamic";

function safeHex(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let seo;
  try {
    const settings = await getAllSettings();
    seo = settings.seo;
  } catch {
    // Fallback cleanly if database is unavailable
  }

  const iconSrc = (seo?.faviconUrl || "/icon.png").trim() || "/icon.png";
  const appleSrc = (seo?.appleTouchIconUrl || "/apple-icon.png").trim() || "/apple-icon.png";

  return {
    name: seo?.manifestName || "MAAS Industrial Ventures Pvt. Limited",
    short_name: seo?.manifestShortName || "MAAS Ventures",
    description:
      seo?.manifestDescription ||
      "Integrated industrial hubs, demarcated industrial plots, and planned residential developments across strategic corridors in India.",
    start_url: "/",
    display: "standalone",
    background_color: safeHex(seo?.backgroundColor, "#f5f4ef"),
    theme_color: safeHex(seo?.themeColor, "#1b2b26"),
    icons: [
      {
        src: iconSrc,
        sizes: "512x512",
        type: iconSrc.endsWith(".svg") ? "image/svg+xml" : "image/png",
      },
      {
        src: appleSrc,
        sizes: "180x180",
        type: appleSrc.endsWith(".svg") ? "image/svg+xml" : "image/png",
      },
    ],
  };
}
