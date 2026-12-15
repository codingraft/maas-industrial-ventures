export const DEFAULT_CANONICAL_ORIGIN = "https://maasindustrialventures.com";

/**
 * Normalizes a configured site URL into a safe, scheme-prefixed origin without a trailing slash.
 */
export function normalizeCanonicalUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return DEFAULT_CANONICAL_ORIGIN;

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return DEFAULT_CANONICAL_ORIGIN;
  }
}

/**
 * Extracts the Google HTML-tag verification token from a raw token or pasted `<meta>` tag.
 * Ignores HTML verification filenames/directives (e.g. `google*.html`), which are served as static files in `public/`.
 */
export function extractGoogleVerificationToken(raw?: string): string | undefined {
  const trimmed = (raw || "").trim();
  if (!trimmed) return undefined;

  const metaMatch = trimmed.match(/content=["']([^"']+)["']/i);
  const candidate = (metaMatch?.[1] || trimmed).trim();
  if (!candidate) return undefined;

  if (/^google-site-verification\s*:/i.test(candidate) || /\.html$/i.test(candidate)) {
    return undefined;
  }
  return candidate;
}
