import React from "react";
import { getSiteChromeData } from "@/lib/services/public-data";
import { SiteHeader } from "./SiteHeader";
import { BreakingNewsTicker } from "./BreakingNewsTicker";
import { SiteFooter } from "./SiteFooter";

export async function PublicShell({ children }: { children: React.ReactNode }) {
  const chrome = await getSiteChromeData();

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader
        identity={chrome.identity}
        categories={chrome.headerCategories}
        regions={chrome.regions}
        socialProfiles={chrome.socialProfiles}
      />
      <BreakingNewsTicker items={chrome.breakingItems} config={chrome.tickerConfig} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">{children}</main>
      <SiteFooter
        identity={chrome.identity}
        categories={chrome.footerCategories}
        socialProfiles={chrome.socialProfiles}
      />
    </div>
  );
}
