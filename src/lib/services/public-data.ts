import { ArticleStatus, AdSlotType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_HOMEPAGE_SECTIONS, HomepageSectionConfig } from "./homepage-defaults";

export async function getSiteChromeData() {
  const [settingsRows, socialProfiles, headerCategories, footerCategories, regions, breakingItems] =
    await Promise.all([
      prisma.websiteSetting.findMany({
        where: {
          key: {
            in: ["site_identity", "breaking_ticker_config", "reach_metrics", "youtube_integration"],
          },
        },
      }),
      prisma.socialProfile.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.category.findMany({
        where: { isActive: true, showInHeader: true },
        orderBy: { sortOrder: "asc" },
        take: 14,
      }),
      prisma.category.findMany({
        where: { isActive: true, showInFooter: true },
        orderBy: { sortOrder: "asc" },
        take: 10,
      }),
      prisma.region.findMany({
        where: { isActive: true, showInNav: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.breakingNewsItem.findMany({
        where: {
          isActive: true,
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }] },
            { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
          ],
        },
        include: {
          article: { select: { slug: true, headline: true } },
        },
        orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
        take: 12,
      }),
    ]);

  const settingsMap = new Map(settingsRows.map((s) => [s.key, s.valueJson as Record<string, unknown>]));

  return {
    identity: (settingsMap.get("site_identity") as {
      name: string;
      hindiName: string;
      tagline: string;
      phone: string;
      email: string;
      copyright: string;
    }) ?? {
      name: "Hak Ki Aawaz 24 News",
      hindiName: "हक की आवाज़ 24 न्यूज़",
      tagline: "उठाएंगे जनता की आवाज",
      phone: "+91 98714 91733",
      email: "hakkiaawaznews24@gmail.com",
      copyright: "© 2026 Hak Ki Aawaz 24 News. सर्वाधिकार सुरक्षित।",
    },
    tickerConfig: (settingsMap.get("breaking_ticker_config") as {
      enabled: boolean;
      speedSeconds: number;
      pauseOnHover: boolean;
      labelHindi: string;
      labelEnglish: string;
    }) ?? {
      enabled: true,
      speedSeconds: 32,
      pauseOnHover: true,
      labelHindi: "ब्रेकिंग न्यूज़",
      labelEnglish: "BREAKING",
    },
    reachMetrics: (settingsMap.get("reach_metrics") as {
      monthlyPageViews: string;
      youtubeViews: string;
      youtubeVideosCount: string;
    }) ?? {
      monthlyPageViews: "1,75,413",
      youtubeViews: "12.8 लाख+",
      youtubeVideosCount: "1,568",
    },
    socialProfiles,
    headerCategories,
    footerCategories,
    regions,
    breakingItems,
  };
}

export const ARTICLE_CARD_SELECT = {
  id: true,
  slug: true,
  headline: true,
  subheadline: true,
  summary: true,
  publishedAt: true,
  viewsCount: true,
  isBreaking: true,
  isFeatured: true,
  isEditorsPick: true,
  category: { select: { name: true, slug: true, hindiName: true } },
  region: { select: { name: true, slug: true, hindiName: true, type: true } },
  author: { select: { name: true, slug: true } },
  featuredImage: { select: { publicUrl: true, altText: true, width: true, height: true } },
} as const;

export async function getPublishedHomepageData(sectionsOverride?: HomepageSectionConfig[]) {
  const publishedLayout = sectionsOverride
    ? null
    : await prisma.homepageLayoutVersion.findFirst({
        where: { status: "PUBLISHED" },
        orderBy: { versionNo: "desc" },
        include: {
          sections: { orderBy: { sortOrder: "asc" } },
        },
      });

  const sections: HomepageSectionConfig[] = sectionsOverride
    ? sectionsOverride
    : publishedLayout && publishedLayout.sections.length > 0
    ? publishedLayout.sections.map((s) => ({
        sectionKey: s.sectionKey,
        title: s.title,
        hindiTitle: s.hindiTitle,
        layoutVariant: s.layoutVariant as HomepageSectionConfig["layoutVariant"],
        isEnabled: s.isEnabled,
        sortOrder: s.sortOrder,
        storyCount: s.storyCount,
        categorySlug: s.categorySlug,
        regionSlug: s.regionSlug,
        pinnedSlugs: Array.isArray(s.pinnedSlugs) ? (s.pinnedSlugs as string[]) : [],
        selectedSlugs: Array.isArray(s.selectedSlugs) ? (s.selectedSlugs as string[]) : [],
        adSlotKey: s.adSlotKey,
      }))
    : DEFAULT_HOMEPAGE_SECTIONS;

  const [latestArticles, trendingArticles, editorsPicks, featuredArticles, videos, liveStreams, activeAds] =
    await Promise.all([
      prisma.article.findMany({
        where: { status: ArticleStatus.PUBLISHED },
        select: ARTICLE_CARD_SELECT,
        orderBy: { publishedAt: "desc" },
        take: 24,
      }),
      prisma.article.findMany({
        where: { status: ArticleStatus.PUBLISHED },
        select: ARTICLE_CARD_SELECT,
        orderBy: [{ viewsCount: "desc" }, { publishedAt: "desc" }],
        take: 8,
      }),
      prisma.article.findMany({
        where: { status: ArticleStatus.PUBLISHED, isEditorsPick: true },
        select: ARTICLE_CARD_SELECT,
        orderBy: { publishedAt: "desc" },
        take: 10,
      }),
      prisma.article.findMany({
        where: { status: ArticleStatus.PUBLISHED, isFeatured: true },
        select: ARTICLE_CARD_SELECT,
        orderBy: { publishedAt: "desc" },
        take: 12,
      }),
      prisma.video.findMany({
        where: { isActive: true },
        orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
        take: 8,
      }),
      prisma.liveStream.findMany({
        where: { isActive: true },
        orderBy: { priority: "desc" },
        take: 2,
      }),
      prisma.adPlacement.findMany({
        where: {
          isActive: true,
          destinationStatus: "VALID",
          AND: [
            { OR: [{ startsAt: null }, { startsAt: { lte: new Date() } }] },
            { OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }] },
          ],
        },
        include: {
          campaign: { include: { advertiser: true } },
          creativeMedia: true,
        },
        orderBy: { priority: "desc" },
      }),
    ]);

  // Preload category articles needed for configured sections
  const categorySlugs = Array.from(
    new Set(sections.map((s) => s.categorySlug).filter((x): x is string => Boolean(x)))
  );
  const categoryArticlesMap: Record<string, typeof latestArticles> = {};
  await Promise.all(
    categorySlugs.map(async (slug) => {
      const rows = await prisma.article.findMany({
        where: {
          status: ArticleStatus.PUBLISHED,
          OR: [
            { category: { slug } },
            { category: { parent: { slug } } },
          ],
        },
        select: ARTICLE_CARD_SELECT,
        orderBy: { publishedAt: "desc" },
        take: 12,
      });
      categoryArticlesMap[slug] = rows;
    })
  );

  // Resolve pinned/selected slugs if any
  const manualSlugs = Array.from(
    new Set(sections.flatMap((s) => [...s.pinnedSlugs, ...s.selectedSlugs]))
  );
  const manualArticlesMap: Record<string, (typeof latestArticles)[number]> = {};
  if (manualSlugs.length > 0) {
    const manualRows = await prisma.article.findMany({
      where: { status: ArticleStatus.PUBLISHED, slug: { in: manualSlugs } },
      select: ARTICLE_CARD_SELECT,
    });
    for (const r of manualRows) {
      manualArticlesMap[r.slug] = r;
    }
  }

  const adsBySlot: Partial<Record<AdSlotType, typeof activeAds>> = {};
  for (const ad of activeAds) {
    const arr = adsBySlot[ad.slot] ?? [];
    arr.push(ad);
    adsBySlot[ad.slot] = arr;
  }

  return {
    layoutVersion: publishedLayout?.versionNo ?? 1,
    sections: sections.filter((s) => s.isEnabled),
    latestArticles,
    trendingArticles,
    editorsPicks: editorsPicks.length > 0 ? editorsPicks : latestArticles.slice(5, 10),
    featuredArticles: featuredArticles.length > 0 ? featuredArticles : latestArticles.slice(0, 6),
    categoryArticlesMap,
    manualArticlesMap,
    videos,
    liveStreams,
    adsBySlot,
  };
}
