import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import {
  DEFAULT_DESCRIPTION,
  GOOGLE_SITE_VERIFICATION,
  KEYWORDS,
  LOGO_URL,
  OPENGRAPH_IMAGE,
  REPO_URL,
  SITE_NAME,
  SITE_URL,
} from "@/lib/site";
import { outfit, inter } from "./fonts";

export const viewport: Viewport = {
  themeColor: "#176B67",
  width: "device-width",
  initialScale: 1,
};

const TITLE = "Polityra Atlas | Open Research & Strategic Analysis";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: TITLE,
    template: "%s | Polityra Atlas",
  },
  description: DEFAULT_DESCRIPTION,
  keywords: KEYWORDS,
  applicationName: SITE_NAME,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  ...(GOOGLE_SITE_VERIFICATION
    ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
    : {}),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: SITE_NAME,
    title: TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [OPENGRAPH_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [OPENGRAPH_IMAGE],
  },
};

const websiteStructuredData = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  description: DEFAULT_DESCRIPTION,
  inLanguage: "en",
  publisher: { "@id": `${SITE_URL}/#organization` },
};

const organizationStructuredData = {
  "@context": "https://schema.org",
  "@type": ["Organization", "ResearchOrganization"],
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: LOGO_URL,
  description: DEFAULT_DESCRIPTION,
  sameAs: [REPO_URL],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} ${inter.variable}`}>
      <body className="min-h-full flex flex-col bg-[#F5F6F2] text-[#172B32]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(websiteStructuredData)
              .replace(/</g, "\\u003c"),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationStructuredData).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
