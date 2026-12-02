import React from "react";
import { PublicShell } from "@/components/public/PublicShell";
import { HomepageSectionsRenderer } from "@/components/public/HomepageSectionsRenderer";
import { getPublishedHomepageData } from "@/lib/services/public-data";
import { getServerUiLocale } from "@/lib/i18n/server-locale";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [data, locale] = await Promise.all([
    getPublishedHomepageData(),
    getServerUiLocale(),
  ]);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    name: "Hak Ki Aawaz 24 News",
    alternateName: "हक की आवाज़ 24 न्यूज़",
    url: siteUrl,
    logo: `${siteUrl}/icon.png`,
  };

  return (
    <PublicShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <HomepageSectionsRenderer data={data} locale={locale} />
    </PublicShell>
  );
}
