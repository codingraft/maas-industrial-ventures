import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { getAllSettings } from "@/lib/db";
import {
  DEFAULT_CANONICAL_ORIGIN,
  extractGoogleVerificationToken,
  normalizeCanonicalUrl,
} from "@/lib/seo";
import { resolveSocialLinks } from "@/components/ui/SocialIcons";
import { EnquiryModal } from "@/components/EnquiryModal";
import "./globals.css";

function normalizeHexColor(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

export async function generateViewport(): Promise<Viewport> {
  try {
    const settings = await getAllSettings();
    return {
      themeColor: normalizeHexColor(settings.seo?.themeColor, "#1b2b26"),
      width: "device-width",
      initialScale: 1,
    };
  } catch {
    return {
      themeColor: "#1b2b26",
      width: "device-width",
      initialScale: 1,
    };
  }
}

export async function generateMetadata(): Promise<Metadata> {
  let settings;
  try {
    settings = await getAllSettings();
  } catch {
    return {
      metadataBase: new URL(DEFAULT_CANONICAL_ORIGIN),
      title: "MAAS Industrial Ventures Pvt Limited | High-Capacity Industrial Infrastructure",
      description:
        "MAAS Industrial Ventures delivers high-capacity, infrastructure-ready industrial addresses engineered for modern manufacturing, strategic warehousing, and institutional capital.",
      alternates: {
        canonical: DEFAULT_CANONICAL_ORIGIN,
      },
    };
  }

  const seo = settings.seo;
  const siteInfo = settings.site_info;

  const siteUrl = normalizeCanonicalUrl(seo?.canonicalUrl);
  const title = seo?.metaTitle || `${siteInfo?.brandName || "MAAS Industrial Ventures"} | High-Capacity Industrial Infrastructure`;
  const description = seo?.metaDescription || siteInfo?.introduction || "A considered industrial address for businesses planning what comes next.";

  const rawOg = (seo?.ogImage || "").trim();
  let ogImageUrl =
    !rawOg || rawOg === "/images/hero-1.jpg"
      ? "/images/og-default.jpg"
      : rawOg;
  if (!ogImageUrl.startsWith("http")) {
    const cleanUrl = siteUrl.replace(/\/$/, "");
    const cleanImg = ogImageUrl.replace(/^\//, "");
    ogImageUrl = `${cleanUrl}/${cleanImg}`;
  }

  const keywordsList = seo?.keywords
    ? seo.keywords.split(",").map((k) => k.trim()).filter(Boolean)
    : undefined;

  const customFavicon = (seo?.faviconUrl || "").trim();
  const customAppleIcon = (seo?.appleTouchIconUrl || "").trim();

  return {
    metadataBase: new URL(siteUrl),
    title,
    description,
    keywords: keywordsList,
    alternates: {
      canonical: siteUrl,
    },
    ...(customFavicon || customAppleIcon
      ? {
          icons: {
            icon: customFavicon || "/favicon.ico",
            shortcut: customFavicon || "/favicon.ico",
            apple: customAppleIcon || customFavicon || "/apple-icon.png",
          },
        }
      : {}),
    robots: {
      index: seo?.robotsIndex ?? true,
      follow: seo?.robotsFollow ?? true,
      googleBot: {
        index: seo?.robotsIndex ?? true,
        follow: seo?.robotsFollow ?? true,
      },
    },
    openGraph: {
      title: seo?.ogTitle || title,
      description: seo?.ogDescription || description,
      url: siteUrl,
      siteName: siteInfo?.brandName || "MAAS Industrial Ventures",
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
          alt: seo?.ogTitle || title,
        },
      ],
      type: (seo?.ogType as "website") || "website",
    },
    twitter: {
      card: seo?.twitterCard || "summary_large_image",
      title: seo?.ogTitle || title,
      description: seo?.ogDescription || description,
      images: [ogImageUrl],
      creator: seo?.twitterHandle || undefined,
    },
    verification: {
      google: extractGoogleVerificationToken(seo?.googleSiteVerification),
      other: seo?.bingSiteVerification
        ? { "msvalidate.01": seo.bingSiteVerification }
        : undefined,
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  let settings;
  let tracking = { gtmId: "", googleAdsId: "", metaPixelId: "" };
  try {
    settings = await getAllSettings();
    if (settings.tracking) {
      tracking = settings.tracking;
    }
  } catch {
    // Fallback if db is initializing
  }

  const seo = settings?.seo;
  const siteInfo = settings?.site_info;

  return (
    <html lang="en">
      <head>
        {/* Schema.org Structured Data (@graph: Organization + WebSite) */}
        {seo?.structuredDataEnabled && siteInfo && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@graph": [
                  {
                    "@type": "Organization",
                    "@id": `${normalizeCanonicalUrl(seo.canonicalUrl)}/#organization`,
                    name: siteInfo.brandName,
                    url: normalizeCanonicalUrl(seo.canonicalUrl),
                    logo: (() => {
                      const rawLogo = (seo.faviconUrl || "/images/maas-mark.png").trim();
                      if (/^https?:\/\//i.test(rawLogo)) return rawLogo;
                      const base = normalizeCanonicalUrl(seo.canonicalUrl);
                      return `${base}/${rawLogo.replace(/^\//, "")}`;
                    })(),
                    description: seo.metaDescription || siteInfo.introduction,
                    telephone: siteInfo.phone || undefined,
                    email: siteInfo.email || undefined,
                    address: siteInfo.address
                      ? {
                          "@type": "PostalAddress",
                          streetAddress: siteInfo.address,
                          addressCountry: "IN",
                        }
                      : undefined,
                    sameAs: resolveSocialLinks(settings?.social_links).map((s) => s.url),
                    contactPoint: siteInfo.phone
                      ? [
                          {
                            "@type": "ContactPoint",
                            telephone: siteInfo.phone,
                            contactType: seo.orgContactType || "sales",
                            areaServed: "IN",
                          },
                        ]
                      : undefined,
                  },
                  {
                    "@type": "WebSite",
                    "@id": `${normalizeCanonicalUrl(seo.canonicalUrl)}/#website`,
                    name: siteInfo.brandName,
                    url: normalizeCanonicalUrl(seo.canonicalUrl),
                    publisher: {
                      "@id": `${normalizeCanonicalUrl(seo.canonicalUrl)}/#organization`,
                    },
                  },
                ],
              }).replace(/</g, "\\u003c"),
            }}
          />
        )}

        {/* Google Tag Manager */}
        {/^GTM-[A-Z0-9]+$/.test(tracking.gtmId) && (
          <Script id="gtm-script" strategy="afterInteractive">
            {`
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','${tracking.gtmId}');
            `}
          </Script>
        )}

        {/* Google Ads / GA4 - Loaded during idle time to prevent hydration blocking */}
        {/^AW-[0-9]+$/.test(tracking.googleAdsId) && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${tracking.googleAdsId}`}
              strategy="lazyOnload"
            />
            <Script id="google-ads-script" strategy="lazyOnload">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${tracking.googleAdsId}');
              `}
            </Script>
          </>
        )}

        {/* Meta Pixel - Loaded during idle time to maintain 100fps rendering */}
        {/^[0-9]+$/.test(tracking.metaPixelId) && (
          <Script id="meta-pixel-script" strategy="lazyOnload">
            {`
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '${tracking.metaPixelId}');
              fbq('track', 'PageView');
            `}
          </Script>
        )}
      </head>
      <body>
        {/^GTM-[A-Z0-9]+$/.test(tracking.gtmId) && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${tracking.gtmId}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}
        {children}
        <EnquiryModal />
      </body>
    </html>
  );
}
