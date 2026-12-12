import type { Metadata } from "next";

/** Public repository. Override with NEXT_PUBLIC_REPO_URL if it moves. */
export const REPO_URL =
  process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/Polityra/Polityra-Atlas";

export const SITE_NAME = "Polityra Atlas";
const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
export const SITE_URL = configuredSiteUrl
  ? new URL(configuredSiteUrl).origin
  : "https://atlas.polityra.org";

export const DEFAULT_DESCRIPTION =
  "Polityra Atlas is an independent, open-source research platform for examining public data across economics, geopolitics, security, resilience, and governance—with transparent methods, sources, and uncertainty.";

/**
 * Search terms that describe the platform. Google ignores the keywords meta
 * tag for ranking, but it improves clarity for other engines, archives, and
 * internal site search relevance.
 */
export const KEYWORDS: string[] = [
  "Polityra",
  "Polityra Atlas",
  "open-source research",
  "open source intelligence",
  "OSINT",
  "geopolitics research",
  "economic analysis",
  "security research",
  "strategic analysis",
  "public data platform",
  "evidence-based research",
  "open-source platform",
  "research methodology",
  "global economics",
  "international affairs",
];

/** Optional Google Search Console verification code (set the env var to enable). */
const googleSiteVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
export const GOOGLE_SITE_VERIFICATION = googleSiteVerification || undefined;

/** Social share image referenced by Open Graph and Twitter cards. */
export const OPENGRAPH_IMAGE = {
  url: "/og-image.png",
  width: 1672,
  height: 941,
  alt: "Polityra Atlas — open-source research and strategic analysis platform",
} as const;

/** Absolute logo URL used by structured data. */
export const LOGO_URL = new URL("/icons/android-chrome-512x512.png", SITE_URL).toString();

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
};

export function createPageMetadata({ title, description, path }: PageMetadataInput): Metadata {
  const canonicalUrl = new URL(path, SITE_URL).toString();
  return {
    title,
    description,
    keywords: KEYWORDS,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: SITE_NAME,
      title,
      description,
      url: canonicalUrl,
      images: [OPENGRAPH_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [OPENGRAPH_IMAGE],
    },
  };
}
