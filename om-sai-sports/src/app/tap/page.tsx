import type { Metadata } from "next";
import TapCard from "@/features/tap/TapCard";
import { BRAND } from "@/lib/config";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/seo";

const title = "Tap to connect";
const description =
  "Tap the OM SAI SPORTS card to chat on WhatsApp, explore custom jersey designs, visit the website, send an email or follow on Instagram.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/tap" },
  keywords: [
    "OM SAI SPORTS NFC card",
    "custom jersey contact",
    "jersey maker Navi Mumbai",
    "OM SAI SPORTS WhatsApp",
  ],
  openGraph: {
    type: "profile",
    url: "/tap",
    siteName: SITE_NAME,
    title: `${title} - ${SITE_NAME}`,
    description,
    images: [
      {
        url: "/HeroSectionbackgrounImage.webp",
        alt: "OM SAI SPORTS custom jersey collection",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} - ${SITE_NAME}`,
    description,
    images: ["/HeroSectionbackgrounImage.webp"],
  },
};

const profileJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  name: `${SITE_NAME} - Tap to connect`,
  url: absoluteUrl("/tap"),
  inLanguage: "en-IN",
  mainEntity: {
    "@type": "Organization",
    name: BRAND.name,
    url: SITE_URL,
    logo: absoluteUrl("/brand/oss-shield.webp"),
    image: absoluteUrl("/HeroSectionbackgrounImage.webp"),
    email: BRAND.email,
    telephone: BRAND.phoneDisplay,
    foundingDate: String(BRAND.foundedYear),
    address: {
      "@type": "PostalAddress",
      addressLocality: "Navi Mumbai",
      addressRegion: "Maharashtra",
      postalCode: "410206",
      addressCountry: "IN",
    },
    sameAs: [BRAND.instagramUrl],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: BRAND.phoneDisplay,
      contactType: "sales",
      availableLanguage: ["English", "Hindi", "Marathi"],
    },
  },
};

export default function TapPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd) }}
      />
      <TapCard />
    </>
  );
}
