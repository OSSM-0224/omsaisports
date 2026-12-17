import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import Providers from "./providers";
import Preloader from "@/components/Preloader";
import PwaRegister from "@/components/PwaRegister";
import { BRAND } from "@/lib/config";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL, absoluteUrl } from "@/lib/seo";

import "../styles/globals.scss";
import "../styles.scss";
import "../night-atelier.scss";
import "../topstitch.scss";
import "../components/DesignShowcase.module.scss";
import "../components/DesignCard.module.scss";
import "../components/design-viewer/viewer.scss";
import "../features/design/DesignDetail.module.scss";
import "../features/tap/tap.scss";
import "../components/Navbar.module.scss";
import "../components/theme/ThemeToggle.module.scss";
import "../components/Preloader.module.scss";
import "../features/hero/Hero.module.scss";

const ogImage = "/HeroSectionbackgrounImage.webp";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  manifest: "/manifest.webmanifest",
  title: {
    default: "OM SAI SPORTS — Jerseys with a story",
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "custom jerseys Navi Mumbai",
    "school jerseys",
    "college jerseys",
    "club sportswear",
    "cricket jerseys",
    "football jerseys",
    "teamwear manufacturer",
    "OM SAI SPORTS",
  ],
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "sports",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: SITE_NAME,
    title: "OM SAI SPORTS — Jerseys with a story",
    description: SITE_DESCRIPTION,
    images: [
      {
        url: ogImage,
        alt: "OM SAI SPORTS custom jersey collection",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OM SAI SPORTS — Jerseys with a story",
    description: SITE_DESCRIPTION,
    images: [ogImage],
  },
  icons: {
    icon: [{ url: "/favicon.png", sizes: "64x64", type: "image/png" }],
    shortcut: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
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
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F5F1" },
    { media: "(prefers-color-scheme: dark)", color: "#0C0C0D" },
  ],
};

const themeInitScript = `(function(){try{var t=localStorage.getItem("oss-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}}catch(e){}})();`;

const localBusinessJsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": absoluteUrl("/#business"),
  name: SITE_NAME,
  url: SITE_URL,
  image: absoluteUrl("/brand/oss-shield.webp"),
  description: SITE_DESCRIPTION,
  foundingDate: String(BRAND.foundedYear),
  founder: {
    "@type": "Person",
    name: BRAND.founder,
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: BRAND.address,
    addressLocality: "Navi Mumbai",
    addressRegion: "Maharashtra",
    postalCode: "410206",
    addressCountry: "IN",
  },
  areaServed: BRAND.region,
  telephone: BRAND.phoneDisplay,
  email: BRAND.email,
  sameAs: [BRAND.instagramUrl],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Anton&family=DM+Sans:wght@400;500;600;700&family=Outfit:wght@400;500;600;700;800;900&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="stylesheet" href="/cursor/cursor.css" />
      </head>
      <body suppressHydrationWarning>
        <Script
          id="theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: themeInitScript }}
        />
        <canvas className="cursor-thread" id="cursor-thread" aria-hidden="true" />
        <div className="cursor" id="cursor" aria-hidden="true">
          <div className="cursor__shirt" id="cursor-shirt">
            <div className="cursor__float" id="cursor-float">
              <img
                className="cursor__image cursor__sleeve cursor__sleeve--left"
                id="cursor-sleeve-left"
                src="/cursor/jersey-sleeve-left.webp"
                width="400"
                height="375"
                alt=""
                draggable={false}
              />
              <img
                className="cursor__image cursor__sleeve cursor__sleeve--right"
                id="cursor-sleeve-right"
                src="/cursor/jersey-sleeve-right.webp"
                width="400"
                height="375"
                alt=""
                draggable={false}
              />
              <img
                className="cursor__image cursor__body"
                id="cursor-image"
                src="/cursor/jersey-body.webp"
                width="400"
                height="375"
                alt=""
                draggable={false}
              />
              <span className="cursor__crest" id="cursor-crest" aria-hidden="true">
                <img
                  src="/brand/oss-shield.webp"
                  width="280"
                  height="349"
                  alt=""
                  draggable={false}
                />
              </span>
            </div>
          </div>
          <span className="cursor__dot" id="cursor-dot" />
          <span className="cursor__label" id="cursor-label" />
          <span className="cursor__burst" id="cursor-burst" />
        </div>

        <div id="root">
          <Providers>
            <Preloader />
            {children}
          </Providers>
        </div>

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
        <Script src="/cursor/cursor.js" strategy="afterInteractive" />
        <PwaRegister />
        <Analytics />
      </body>
    </html>
  );
}
