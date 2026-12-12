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
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: SITE_NAME,
      title,
      description,
      url: canonicalUrl,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}
