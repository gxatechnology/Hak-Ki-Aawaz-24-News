import React from "react";
import Link from "next/link";
import { AdSlotType } from "@prisma/client";
import { ArrowRight, Award, Play, TrendingUp, Tv } from "lucide-react";
import { ArticleCard, ArticleCardData } from "./ArticleCard";
import { AdBannerSlot, PublicAdItem } from "./AdBannerSlot";
import { NewsletterBox } from "./NewsletterBox";
import { LiveTvCard } from "./LiveTvCard";
import type { HomepageSectionConfig } from "@/lib/services/homepage-defaults";
import type { UiLocale } from "@/lib/i18n/taxonomy";

export interface HomepageRenderPayload {
  sections: HomepageSectionConfig[];
  latestArticles: ArticleCardData[];
  trendingArticles: ArticleCardData[];
  editorsPicks: ArticleCardData[];
  featuredArticles: ArticleCardData[];
  categoryArticlesMap: Record<string, ArticleCardData[]>;
  manualArticlesMap: Record<string, ArticleCardData>;
  videos: Array<{
    id: string;
    youtubeVideoId: string;
    title: string;
    watchUrl: string;
    thumbnailUrl: string;
    duration: string | null;
    formatType: string;
  }>;
  liveStreams: Array<{
    id: string;
    title: string;
    channelName: string;
    embedUrl: string;
    watchUrl: string | null;
    youtubeVideoId: string | null;
    isThirdParty: boolean;
  }>;
  adsBySlot: Partial<Record<AdSlotType, PublicAdItem[]>>;
}

function resolveSectionArticles(
  sec: HomepageSectionConfig,
  data: HomepageRenderPayload,
  usedSlugs: Set<string>
): ArticleCardData[] {
  const chosen: ArticleCardData[] = [];
  const localSeen = new Set<string>();

  const pushUnique = (art: ArticleCardData | undefined) => {
    if (!art || localSeen.has(art.slug)) return;
    localSeen.add(art.slug);
    chosen.push(art);
  };

  for (const slug of sec.pinnedSlugs || []) {
    pushUnique(data.manualArticlesMap[slug]);
  }
  for (const slug of sec.selectedSlugs || []) {
    pushUnique(data.manualArticlesMap[slug]);
  }

  let pool: ArticleCardData[] = data.latestArticles;
  if (sec.categorySlug && data.categoryArticlesMap[sec.categorySlug]) {
    pool = data.categoryArticlesMap[sec.categorySlug]!;
  } else if (sec.sectionKey === "editors_picks") {
    pool = data.editorsPicks;
  } else if (sec.sectionKey === "lead_and_featured") {
    pool = data.featuredArticles;
  }

  // Strictly prioritize articles not already rendered higher up on the homepage
  for (const art of pool) {
    if (chosen.length >= sec.storyCount) break;
    if (!usedSlugs.has(art.slug)) {
      pushUnique(art);
    }
  }

  // Category sections fall back ONLY within their own category pool so unrelated stories never duplicate across sections
  if (!sec.categorySlug && chosen.length < sec.storyCount) {
    for (const art of pool) {
      if (chosen.length >= sec.storyCount) break;
      pushUnique(art);
    }
  }

  for (const c of chosen) usedSlugs.add(c.slug);
  return chosen.slice(0, sec.storyCount);
}

export function HomepageSectionsRenderer({
  data,
  locale = "hi",
  disableTrackingAds = false,
}: {
  data: HomepageRenderPayload;
  locale?: UiLocale;
  disableTrackingAds?: boolean;
}) {
  const isHi = locale === "hi";
  const usedSlugs = new Set<string>();

  return (
    <div className="space-y-6 sm:space-y-7">
      {data.sections
        .filter((s) => s.isEnabled)
        .map((sec) => {
          const sectionHeading = isHi ? sec.hindiTitle || sec.title : sec.title || sec.hindiTitle;

          if (sec.layoutVariant === "ad-banner") {
            const slotKey = (sec.adSlotKey as AdSlotType) || AdSlotType.HOMEPAGE_MAIN_TOP;
            const slotAds = data.adsBySlot[slotKey];
            return (
              <div key={sec.sectionKey}>
                {disableTrackingAds && slotAds && slotAds[0] ? (
                  <div className="mx-auto max-w-4xl rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 text-center text-xs">
                    <span className="block text-[10px] font-bold uppercase text-[var(--text-muted)]">
                      विज्ञापन · {slotKey}
                    </span>
                    {slotAds[0].creativeMedia?.publicUrl || slotAds[0].creativeUrl ? (
                      <img
                        src={slotAds[0].creativeMedia?.publicUrl || slotAds[0].creativeUrl || ""}
                        alt={slotAds[0].title}
                        className="mx-auto mt-1 max-h-20 object-contain"
                      />
                    ) : (
                      <span className="font-bold">{slotAds[0].title}</span>
                    )}
                  </div>
                ) : (
                  <AdBannerSlot ads={slotAds} />
                )}
              </div>
            );
          }

          if (sec.layoutVariant === "newsletter-cta") {
            return <NewsletterBox key={sec.sectionKey} />;
          }

          if (sec.layoutVariant === "live-tv-split" || sec.layoutVariant === "video-shelf") {
            const activeStream = data.liveStreams[0];
            if (data.videos.length === 0 && !activeStream) return null;
            return (
              <section
                key={sec.sectionKey}
                className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
              >
                <div className="mb-4 flex items-center justify-between border-b-2 border-[var(--accent-crimson)] pb-2">
                  <div className="flex items-center gap-2">
                    <Tv className="h-5 w-5 text-[var(--accent-crimson)]" aria-hidden="true" />
                    <h2 className="text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
                      {sectionHeading}
                    </h2>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-bold">
                    <Link href="/live" className="text-[var(--accent-crimson)] hover:underline">
                      {isHi ? "लाइव टीवी →" : "Live TV →"}
                    </Link>
                    <Link href="/videos" className="text-[var(--text-secondary)] hover:underline">
                      {isHi ? "सभी वीडियो →" : "All Videos →"}
                    </Link>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                  {sec.layoutVariant === "live-tv-split" && (
                    <div className="space-y-2.5 lg:col-span-5">
                      {activeStream ? (
                        <LiveTvCard
                          title={activeStream.title}
                          channelName={activeStream.channelName}
                          embedUrl={activeStream.embedUrl}
                          watchUrl={activeStream.watchUrl}
                          youtubeVideoId={activeStream.youtubeVideoId}
                          isThirdParty={activeStream.isThirdParty}
                        />
                      ) : (
                        <div className="flex aspect-video items-center justify-center rounded bg-[var(--bg-subtle)] text-xs text-[var(--text-muted)]">
                          No live stream active
                        </div>
                      )}
                      <p className="text-xs text-[var(--text-muted)]">
                        {isHi
                          ? "आधिकारिक YouTube चैनल @hakkiaawaz24news की ताज़ा वीडियो रिपोर्ट्स देखें।"
                          : "Latest official video reports from @hakkiaawaz24news."}
                      </p>
                    </div>
                  )}

                  <div
                    className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${
                      sec.layoutVariant === "live-tv-split" ? "lg:col-span-7" : "lg:col-span-12 lg:grid-cols-4"
                    }`}
                  >
                    {data.videos.slice(0, sec.storyCount || 4).map((vid) => (
                      <Link
                        key={vid.id}
                        href={`/videos#v-${vid.youtubeVideoId}`}
                        className="group flex flex-col overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] transition hover:border-[var(--accent-crimson)]"
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                          <img
                            src={vid.thumbnailUrl}
                            alt={vid.title}
                            width={480}
                            height={360}
                            loading="eager"
                            decoding="async"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                          />
                          <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition group-hover:bg-black/30">
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-crimson)] text-white shadow">
                              <Play className="h-4 w-4 fill-current pl-0.5" />
                            </span>
                          </span>
                          {vid.duration && (
                            <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                              {vid.duration}
                            </span>
                          )}
                          <span className="absolute left-2 top-2 rounded bg-[var(--accent-crimson)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {vid.formatType === "SHORT" ? "SHORTS" : isHi ? "वीडियो रिपोर्ट" : "VIDEO"}
                          </span>
                        </div>
                        <div className="p-2.5">
                          <h3 className="line-clamp-2 text-xs font-bold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-crimson)] sm:text-sm">
                            {vid.title}
                          </h3>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          const articles = resolveSectionArticles(sec, data, usedSlugs);
          if (articles.length === 0) return null;

          if (sec.layoutVariant === "hero-split") {
            const [lead, ...secondary] = articles;
            const leadBullets = data.latestArticles
              .filter((a) => !articles.some((x) => x.slug === a.slug))
              .slice(0, 3);
            const heroRailLatest = data.latestArticles
              .filter((a) => !articles.some((x) => x.slug === a.slug))
              .slice(0, 5);
            for (const x of heroRailLatest) usedSlugs.add(x.slug);

            return (
              <section key={sec.sectionKey} aria-label={sec.title}>
                <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
                  {/* Lead Story + Quick Bullets */}
                  <div className="lg:col-span-5">
                    {lead && (
                      <ArticleCard
                        article={lead}
                        variant="lead"
                        relatedBullets={leadBullets}
                        locale={locale}
                        eager
                      />
                    )}
                  </div>

                  {/* Secondary Featured 2x2 Grid (compact horizontal on mobile) */}
                  <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:col-span-4">
                    {secondary.slice(0, 4).map((art) => (
                      <ArticleCard
                        key={art.id}
                        article={art}
                        variant="standard"
                        locale={locale}
                        mobileCompact
                        eager
                      />
                    ))}
                  </div>

                  {/* Latest & Trending Rail */}
                  <aside className="flex flex-col gap-4 lg:col-span-3">
                    <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
                      <div className="mb-2.5 flex items-center justify-between border-b-2 border-[var(--accent-crimson)] pb-1.5">
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent-crimson)]">
                          {isHi ? "ताज़ा खबरें · Latest" : "Latest News"}
                        </h2>
                        <Link href="/latest" className="text-xs font-bold hover:underline">
                          {isHi ? "सभी →" : "All →"}
                        </Link>
                      </div>
                      <div className="space-y-2.5">
                        {heroRailLatest.map((art) => (
                          <ArticleCard key={art.id} article={art} variant="compact" locale={locale} />
                        ))}
                      </div>
                    </div>

                    <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5">
                      <div className="mb-2.5 flex items-center gap-1.5 border-b-2 border-[var(--brand-navy)] pb-1.5">
                        <TrendingUp className="h-4 w-4 text-[var(--accent-crimson)]" aria-hidden="true" />
                        <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                          {isHi ? "लोकप्रिय · Most Read" : "Trending / Most Read"}
                        </h2>
                      </div>
                      <ol className="space-y-2 text-xs">
                        {data.trendingArticles.slice(0, 5).map((art, i) => (
                          <li
                            key={art.id}
                            className="flex items-start gap-2 border-b border-[var(--border-hairline)] pb-2 last:border-b-0 last:pb-0"
                          >
                            <span className="mt-0.5 shrink-0 font-mono font-extrabold text-[var(--accent-crimson)]">
                              {`0${i + 1}`}
                            </span>
                            <Link
                              href={`/article/${art.slug}`}
                              className="line-clamp-2 font-semibold leading-snug text-[var(--text-primary)] hover:text-[var(--accent-crimson)]"
                            >
                              {art.headline}
                            </Link>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </aside>
                </div>
              </section>
            );
          }

          if (sec.layoutVariant === "list-compact") {
            return (
              <section
                key={sec.sectionKey}
                className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5"
              >
                <div className="mb-4 flex items-center gap-2 border-b-2 border-[var(--accent-crimson)] pb-2">
                  <Award className="h-5 w-5 text-[var(--accent-crimson)]" aria-hidden="true" />
                  <h2 className="text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
                    {sectionHeading}
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  {articles.map((art) => (
                    <ArticleCard key={art.id} article={art} variant="compact" locale={locale} />
                  ))}
                </div>
              </section>
            );
          }

          const gridCols =
            sec.layoutVariant === "grid-4"
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

          return (
            <section key={sec.sectionKey}>
              <div className="mb-3 flex items-center justify-between border-b-2 border-[var(--accent-crimson)] pb-1.5">
                <h2 className="text-base font-extrabold text-[var(--text-primary)] sm:text-lg">
                  {sectionHeading}
                </h2>
                {sec.categorySlug && (
                  <Link
                    href={`/category/${sec.categorySlug}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-crimson)] hover:underline"
                  >
                    <span>{isHi ? "और देखें" : "View All"}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                <div
                  className={`grid items-start gap-3.5 ${gridCols} ${
                    sec.adSlotKey && data.adsBySlot[sec.adSlotKey as AdSlotType]?.length
                      ? "lg:col-span-9"
                      : "lg:col-span-12"
                  }`}
                >
                  {articles.map((art) => (
                    <ArticleCard
                      key={art.id}
                      article={art}
                      variant="standard"
                      locale={locale}
                      mobileCompact
                      eager
                    />
                  ))}
                </div>

                {sec.adSlotKey && (data.adsBySlot[sec.adSlotKey as AdSlotType]?.length ?? 0) > 0 && (
                  <div className="lg:col-span-3">
                    <AdBannerSlot
                      ads={data.adsBySlot[sec.adSlotKey as AdSlotType]}
                      variant="sidebar"
                    />
                  </div>
                )}
              </div>
            </section>
          );
        })}
    </div>
  );
}
