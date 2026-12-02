import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import {
  ArticleStatus,
  AdSlotType,
  DestinationStatus,
  LanguageCode,
  MediaRole,
  RegionType,
  StaticPageType,
  VideoFormatType,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sanitizeArticleHtml, validateDestinationUrl } from "@/lib/security/sanitize";
import { getStorageDriver } from "@/lib/storage";
import { extractImageDimensions } from "@/lib/media/dimensions";
import { getHindiLabel } from "@/lib/i18n/taxonomy";

export interface Phase1ImportOptions {
  mode: "DRY_RUN" | "EXECUTE";
  sampleLimit?: number; // e.g. 60 for local dev sample; undefined = all
  createdById?: string;
}

export interface Phase1ImportReport {
  mode: "DRY_RUN" | "EXECUTE";
  sampleLimit: number | null;
  categories: { total: number; valid: number; upserted: number };
  authors: { total: number; upserted: number };
  articles: {
    totalConsidered: number;
    valid: number;
    inserted: number;
    updated: number;
    skipped: number;
    missingFeaturedImage: number;
    duplicateHeadlinesPreserved: number;
  };
  media: { totalCopied: number; skipped: number };
  videos: { total: number; upserted: number };
  advertisements: {
    total: number;
    validActive: number;
    flaggedPlaceholder: number;
  };
  legalAndStaticPages: { total: number; upserted: number };
  errors: string[];
}

interface RawCategory {
  name: string;
  slug: string;
  url: string;
  title?: string;
  meta_description?: string;
  parent_category?: { name: string; href: string } | null;
  in_header_nav?: boolean;
  in_footer?: boolean;
}

interface RawArticle {
  slug: string;
  url: string;
  canonical_url?: string;
  headline: string;
  summary?: string | null;
  body_text: string;
  body_paragraphs?: string[];
  category: string;
  category_slug: string;
  author: string;
  published_at: string;
  modified_at: string;
  views_count?: number | null;
  featured_image_url?: string | null;
  featured_image_local_path?: string | null;
  featured_image_alt?: string | null;
  featured_image_sha256?: string | null;
  seo_meta?: {
    title?: string | null;
    description?: string | null;
    keywords?: string | null;
    og_title?: string | null;
    og_description?: string | null;
    og_image?: string | null;
  };
  matched_partial_headline?: boolean;
}

function slugifyAuthor(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function paragraphsToSafeHtml(paragraphs: string[] | undefined, fallbackText: string): string {
  const list = paragraphs && paragraphs.length > 0 ? paragraphs : fallbackText.split(/\n+/).filter(Boolean);
  const rawHtml = list.map((p) => `<p>${p.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`).join("\n");
  return sanitizeArticleHtml(rawHtml);
}

function parseCsvRows(raw: string): Record<string, string>[] {
  const lines = raw.replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!;
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  };
  const headers = parseLine(lines[0]!);
  return lines.slice(1).map((l) => {
    const vals = parseLine(l);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h.trim()] = vals[idx] ?? "";
    });
    return row;
  });
}

function extractCleanMembershipTerms(rawText: string): string {
  const startIdx = rawText.indexOf("नियम और शर्तें");
  const sliced = startIdx >= 0 ? rawText.slice(startIdx) : rawText;
  const endIdx = sliced.indexOf("\nमैंने ऊपर दी गई शर्तें");
  return (endIdx >= 0 ? sliced.slice(0, endIdx) : sliced).trim();
}

const REGION_SLUGS = new Set([
  "haryana",
  "delhi-ncr",
  "gurugram",
  "rohtak",
  "panchkula",
  "punjab",
  "chandigarh",
  "himachal-pradesh",
  "north-india",
  "utter-pardesh",
  "rajasthan",
  "madhya-pradesh",
  "uttarakhand",
  "jammu-kashmir",
  "bihar",
  "maharashtra",
]);

const CITY_SLUGS = new Set(["gurugram", "rohtak", "panchkula", "chandigarh"]);

export async function runPhase1Import(options: Phase1ImportOptions): Promise<Phase1ImportReport> {
  const root = process.cwd();
  const [catsRaw, artsRaw, socialRaw, adsRaw, bizRaw, legalRaw] = await Promise.all([
    fs.readFile(path.join(root, "categories.json"), "utf8").then(JSON.parse) as Promise<RawCategory[]>,
    fs.readFile(path.join(root, "news_articles.json"), "utf8").then(JSON.parse) as Promise<RawArticle[]>,
    fs.readFile(path.join(root, "social_media_links.json"), "utf8").then(JSON.parse),
    fs.readFile(path.join(root, "advertisements.json"), "utf8").then(JSON.parse),
    fs.readFile(path.join(root, "business_information.json"), "utf8").then(JSON.parse),
    fs.readFile(path.join(root, "legal_pages.json"), "utf8").then(JSON.parse),
  ]);

  // Select representative sample (prioritizing the 27 homepage headline matches + diverse categories)
  let selectedArticles = artsRaw;
  if (options.sampleLimit && options.sampleLimit < artsRaw.length) {
    const priority = artsRaw.filter((a) => a.matched_partial_headline);
    const seen = new Set(priority.map((a) => a.slug));
    const rest = artsRaw.filter((a) => !seen.has(a.slug));
    selectedArticles = [...priority, ...rest].slice(0, options.sampleLimit);
  }

  const headlineFreq = new Map<string, number>();
  for (const a of selectedArticles) {
    headlineFreq.set(a.headline, (headlineFreq.get(a.headline) ?? 0) + 1);
  }
  const duplicateHeadlinesPreserved = Array.from(headlineFreq.values()).filter((c) => c > 1).length;

  const uniqueAuthors = Array.from(new Set(selectedArticles.map((a) => (a.author || "Editorial Desk").trim())));

  const report: Phase1ImportReport = {
    mode: options.mode,
    sampleLimit: options.sampleLimit ?? null,
    categories: { total: catsRaw.length, valid: 0, upserted: 0 },
    authors: { total: uniqueAuthors.length, upserted: 0 },
    articles: {
      totalConsidered: selectedArticles.length,
      valid: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      missingFeaturedImage: selectedArticles.filter((a) => !a.featured_image_url).length,
      duplicateHeadlinesPreserved,
    },
    media: { totalCopied: 0, skipped: 0 },
    videos: { total: socialRaw.videos_catalog_on_site?.videos?.length ?? 0, upserted: 0 },
    advertisements: {
      total: adsRaw.banner_creatives?.length ?? 0,
      validActive: 0,
      flaggedPlaceholder: 0,
    },
    legalAndStaticPages: { total: 0, upserted: 0 },
    errors: [],
  };

  // Validate categories & articles before touching DB
  for (const c of catsRaw) {
    if (c.slug && c.name) report.categories.valid++;
    else report.errors.push(`Invalid category: ${JSON.stringify(c)}`);
  }
  for (const a of selectedArticles) {
    if (a.slug && a.headline && a.body_text && a.category_slug) report.articles.valid++;
    else report.errors.push(`Invalid article: ${a.slug}`);
  }
  for (const ad of adsRaw.banner_creatives ?? []) {
    const check = validateDestinationUrl(ad.target_href);
    if (check.ok && check.status === "VALID") report.advertisements.validActive++;
    else report.advertisements.flaggedPlaceholder++;
  }

  const staticPageCount =
    Object.keys(legalRaw ?? {}).length + Object.keys(bizRaw.pages_content ?? {}).length;
  report.legalAndStaticPages.total = staticPageCount;

  if (options.mode === "DRY_RUN") {
    await prisma.importJob.create({
      data: {
        jobType: options.sampleLimit ? "phase1_sample" : "phase1_full",
        mode: "DRY_RUN",
        status: report.errors.length === 0 ? "COMPLETED" : "FAILED",
        totalRecords: selectedArticles.length,
        insertedCount: 0,
        updatedCount: 0,
        skippedCount: selectedArticles.length,
        errorCount: report.errors.length,
        reportJson: JSON.parse(JSON.stringify(report)),
        createdById: options.createdById ?? null,
        finishedAt: new Date(),
      },
    });
    return report;
  }

  // EXECUTE MODE
  const job = await prisma.importJob.create({
    data: {
      jobType: options.sampleLimit ? "phase1_sample" : "phase1_full",
      mode: "EXECUTE",
      status: "RUNNING",
      totalRecords: selectedArticles.length,
      createdById: options.createdById ?? null,
    },
  });

  try {
    const storage = getStorageDriver();

    // 1. Categories + Regional Hierarchy
    const catSlugToId = new Map<string, string>();
    const regionSlugToId = new Map<string, string>();

    for (let idx = 0; idx < catsRaw.length; idx++) {
      const c = catsRaw[idx]!;
      const hindiName = getHindiLabel(c.slug, c.name);
      const cat = await prisma.category.upsert({
        where: { slug: c.slug },
        update: {
          name: c.name,
          hindiName,
          seoTitle: c.title ?? null,
          seoDescription: c.meta_description ?? null,
          showInHeader: Boolean(c.in_header_nav),
          showInFooter: Boolean(c.in_footer),
          legacyUrl: c.url,
          sortOrder: idx,
        },
        create: {
          slug: c.slug,
          name: c.name,
          hindiName,
          seoTitle: c.title ?? null,
          seoDescription: c.meta_description ?? null,
          showInHeader: Boolean(c.in_header_nav),
          showInFooter: Boolean(c.in_footer),
          legacyUrl: c.url,
          sortOrder: idx,
        },
      });
      catSlugToId.set(c.slug, cat.id);
      report.categories.upserted++;

      if (REGION_SLUGS.has(c.slug)) {
        const rType = CITY_SLUGS.has(c.slug)
          ? RegionType.CITY
          : c.slug === "north-india"
          ? RegionType.REGION
          : RegionType.STATE;
        const reg = await prisma.region.upsert({
          where: { slug: c.slug },
          update: { name: c.name, hindiName, type: rType, sortOrder: idx },
          create: { slug: c.slug, name: c.name, hindiName, type: rType, sortOrder: idx },
        });
        regionSlugToId.set(c.slug, reg.id);
      }
    }

    // Second pass: parent category & parent region links
    for (const c of catsRaw) {
      if (c.parent_category?.href) {
        const parentSlug = c.parent_category.href.replace(/^\/category\//, "").replace(/\/$/, "");
        const parentId = catSlugToId.get(parentSlug);
        if (parentId) {
          await prisma.category.update({
            where: { slug: c.slug },
            data: { parentId },
          });
        }
        const childRegId = regionSlugToId.get(c.slug);
        const parentRegId = regionSlugToId.get(parentSlug);
        if (childRegId && parentRegId) {
          await prisma.region.update({
            where: { id: childRegId },
            data: { parentId: parentRegId },
          });
        }
      }
    }

    // 2. Authors & Reporters
    const authorNameToId = new Map<string, string>();
    for (const name of uniqueAuthors) {
      const slug = slugifyAuthor(name) || "editorial-desk";
      const author = await prisma.author.upsert({
        where: { slug },
        update: { name },
        create: {
          slug,
          name,
          designation: "News Desk Correspondent",
        },
      });
      authorNameToId.set(name, author.id);
      await prisma.reporter.upsert({
        where: { slug },
        update: { name },
        create: {
          slug,
          name,
          beat: "Delhi NCR & Haryana",
        },
      });
      report.authors.upserted++;
    }

    // 3. Articles + Featured Media
    for (let i = 0; i < selectedArticles.length; i++) {
      const a = selectedArticles[i]!;
      let featuredImageId: string | null = null;

      if (a.featured_image_local_path) {
        const localAbs = path.resolve(root, a.featured_image_local_path);
        try {
          const buf = await fs.readFile(localAbs);
          const relKey = a.featured_image_local_path.replace(/^media[\\/]/, "").replace(/\\/g, "/");
          const ext = path.extname(relKey).toLowerCase();
          const mime =
            ext === ".png"
              ? "image/png"
              : ext === ".svg"
              ? "image/svg+xml"
              : ext === ".jpg" || ext === ".jpeg"
              ? "image/jpeg"
              : "image/webp";

          const existingMedia = await prisma.mediaAsset.findUnique({
            where: { storageKey: relKey },
          });
          if (existingMedia) {
            featuredImageId = existingMedia.id;
            report.media.skipped++;
          } else {
            const stored = await storage.put(relKey, buf, mime);
            const dims = extractImageDimensions(buf, mime);
            const asset = await prisma.mediaAsset.create({
              data: {
                storageKey: stored.storageKey,
                publicUrl: stored.publicUrl,
                originalUrl: a.featured_image_url ?? null,
                fileName: path.basename(relKey),
                mimeType: mime,
                bytes: buf.length,
                width: dims.width,
                height: dims.height,
                sha256: stored.sha256,
                altText: a.featured_image_alt || a.headline,
                role: MediaRole.ARTICLE_FEATURED,
              },
            });
            featuredImageId = asset.id;
            report.media.totalCopied++;
          }
        } catch (err) {
          report.errors.push(`Media error for ${a.slug}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      const categoryId = catSlugToId.get(a.category_slug) ?? Array.from(catSlugToId.values())[0]!;
      const regionId = regionSlugToId.get(a.category_slug) ?? null;
      const authorId = authorNameToId.get((a.author || "Editorial Desk").trim())!;
      const bodyHtml = paragraphsToSafeHtml(a.body_paragraphs, a.body_text);
      const existingArt = await prisma.article.findUnique({ where: { slug: a.slug } });

      const articleData = {
        legacyUrl: a.url,
        status: ArticleStatus.PUBLISHED,
        primaryLanguage: LanguageCode.HI,
        headline: a.headline,
        summary: a.summary ?? null,
        bodyHtml,
        bodyText: a.body_text,
        featuredImageId,
        categoryId,
        regionId,
        authorId,
        isBreaking: i < 5,
        isFeatured: Boolean(a.matched_partial_headline) || i < 8,
        isEditorsPick: i >= 8 && i < 15,
        viewsCount: a.views_count ?? 0,
        seoTitle: a.seo_meta?.title ?? a.headline,
        seoDescription: a.seo_meta?.description ?? a.summary ?? null,
        seoKeywords: a.seo_meta?.keywords ?? null,
        canonicalUrl: a.canonical_url ?? `/article/${a.slug}`,
        ogTitle: a.seo_meta?.og_title ?? a.headline,
        ogDescription: a.seo_meta?.og_description ?? a.summary ?? null,
        ogImageUrl: a.seo_meta?.og_image ?? null,
        publishedAt: new Date(a.published_at),
      };

      if (existingArt) {
        await prisma.article.update({
          where: { slug: a.slug },
          data: articleData,
        });
        report.articles.updated++;
      } else {
        const created = await prisma.article.create({
          data: {
            slug: a.slug,
            ...articleData,
          },
        });
        await prisma.articleRevision.create({
          data: {
            articleId: created.id,
            revisionNo: 1,
            status: ArticleStatus.PUBLISHED,
            headline: a.headline,
            summary: a.summary ?? null,
            bodyHtml,
          },
        });
        report.articles.inserted++;
      }
    }

    // 4. Videos
    for (let idx = 0; idx < (socialRaw.videos_catalog_on_site?.videos ?? []).length; idx++) {
      const v = socialRaw.videos_catalog_on_site.videos[idx];
      const localThumbUrl = v.thumbnail_local_path
        ? `/api/media/${String(v.thumbnail_local_path).replace(/^media[\\/]/, "").replace(/\\/g, "/")}`
        : v.thumbnail_url;
      await prisma.video.upsert({
        where: { youtubeVideoId: v.video_id },
        update: {
          title: v.title,
          watchUrl: v.youtube_watch_url,
          embedUrl: `https://www.youtube-nocookie.com/embed/${v.video_id}`,
          thumbnailUrl: localThumbUrl,
          duration: v.duration ?? null,
          formatType: v.format_badge === "SHORTS" ? VideoFormatType.SHORT : VideoFormatType.VIDEO_REPORT,
          isOfficialChannelVideo: true,
          isFeatured: idx < 3,
        },
        create: {
          youtubeVideoId: v.video_id,
          title: v.title,
          watchUrl: v.youtube_watch_url,
          embedUrl: `https://www.youtube-nocookie.com/embed/${v.video_id}`,
          thumbnailUrl: localThumbUrl,
          duration: v.duration ?? null,
          formatType: v.format_badge === "SHORTS" ? VideoFormatType.SHORT : VideoFormatType.VIDEO_REPORT,
          isOfficialChannelVideo: true,
          isFeatured: idx < 3,
          isActive: true,
          publishedAt: new Date(Date.now() - idx * 86400000),
        },
      });
      report.videos.upserted++;
    }

    // 5. Third-party Live Streams
    for (const emb of socialRaw.third_party_embeds ?? []) {
      const existingLive = await prisma.liveStream.findFirst({
        where: { youtubeVideoId: emb.video_id },
      });
      if (!existingLive) {
        await prisma.liveStream.create({
          data: {
            title: emb.title_on_site || "सांसद टीवी लाइव",
            channelName: emb.owner_channel_name || "Sansad TV",
            youtubeVideoId: emb.video_id,
            embedUrl: emb.embed_url,
            watchUrl: emb.watch_url,
            isThirdParty: true,
            isActive: true,
            priority: 1,
          },
        });
      }
    }

    // 6. Social Profiles
    const profs = socialRaw.official_profiles ?? {};
    const socialEntries = [
      {
        platform: "youtube",
        label: "YouTube",
        handle: profs.youtube?.handle ?? "@hakkiaawaz24news",
        channelId: profs.youtube?.channel_id ?? "UCEgs_hR5x1HDKFQwrHwQCEw",
        url: profs.youtube?.handle_url ?? "https://www.youtube.com/@hakkiaawaz24news",
        canonicalUrl: profs.youtube?.canonical_channel_url ?? "https://www.youtube.com/channel/UCEgs_hR5x1HDKFQwrHwQCEw",
        statsText: `${profs.youtube?.subscribers_display ?? "4.77K subscribers"} · ${profs.youtube?.video_count_display ?? "1,568 videos"}`,
        sortOrder: 1,
      },
      {
        platform: "facebook",
        label: "Facebook",
        handle: "Hak Ki Aawaz 24 News",
        channelId: null,
        url: profs.facebook?.url ?? "https://www.facebook.com/share/1PTQ1Ho9RN/",
        canonicalUrl: profs.facebook?.url ?? null,
        statsText: null,
        sortOrder: 2,
      },
      {
        platform: "instagram",
        label: "Instagram",
        handle: profs.instagram?.handle ?? "@hakkiaawaz24news",
        channelId: null,
        url: profs.instagram?.url ?? "https://www.instagram.com/hakkiaawaz24news",
        canonicalUrl: profs.instagram?.url ?? null,
        statsText: null,
        sortOrder: 3,
      },
      {
        platform: "x",
        label: "X",
        handle: profs.x?.handle ?? "@HakkiAawaz",
        channelId: null,
        url: profs.x?.url ?? "https://x.com/HakkiAawaz",
        canonicalUrl: profs.x?.url ?? null,
        statsText: null,
        sortOrder: 4,
      },
      {
        platform: "whatsapp",
        label: "WhatsApp",
        handle: profs.whatsapp?.phone ?? "+91 98714 91733",
        channelId: null,
        url: profs.whatsapp?.url ?? "https://wa.me/919871491733",
        canonicalUrl: profs.whatsapp?.url ?? null,
        statsText: null,
        sortOrder: 5,
      },
    ];
    for (const sp of socialEntries) {
      await prisma.socialProfile.upsert({
        where: { platform: sp.platform },
        update: sp,
        create: { ...sp, isOfficial: true, isVerified: true, isActive: true },
      });
    }

    // 7. Advertisers, Campaigns & Flagged/Valid Placements
    const advertiserCache = new Map<string, string>();
    for (const ad of adsRaw.banner_creatives ?? []) {
      const advName = (ad.advertiser_label_from_alt || "Unknown Advertiser").trim();
      let advId = advertiserCache.get(advName);
      if (!advId) {
        const existingAdv = await prisma.advertiser.findFirst({ where: { name: advName } });
        if (existingAdv) {
          advId = existingAdv.id;
        } else {
          const createdAdv = await prisma.advertiser.create({
            data: {
              name: advName,
              websiteUrl: ad.is_placeholder_target ? null : ad.target_href,
              notes: "Imported from Phase 01 ad inventory audit",
            },
          });
          advId = createdAdv.id;
        }
        advertiserCache.set(advName, advId);
      }

      let camp = await prisma.adCampaign.findFirst({ where: { advertiserId: advId } });
      if (!camp) {
        camp = await prisma.adCampaign.create({
          data: {
            advertiserId: advId,
            name: `${advName} — Phase 01 Imported Campaign`,
            isActive: !ad.is_placeholder_target,
          },
        });
      }

      // Copy creative into storage
      let creativeMediaId: string | null = null;
      let creativeUrl: string | null = null;
      if (ad.creative_local_path) {
        try {
          const buf = await fs.readFile(path.resolve(root, ad.creative_local_path));
          const relKey = ad.creative_local_path.replace(/^media[\\/]/, "").replace(/\\/g, "/");
          const ext = path.extname(relKey).toLowerCase();
          const mime = ext === ".png" ? "image/png" : ext === ".jpg" ? "image/jpeg" : "image/webp";
          const existingM = await prisma.mediaAsset.findUnique({ where: { storageKey: relKey } });
          if (existingM) {
            creativeMediaId = existingM.id;
            creativeUrl = existingM.publicUrl;
          } else {
            const stored = await storage.put(relKey, buf, mime);
            const dims = extractImageDimensions(buf, mime);
            const asset = await prisma.mediaAsset.create({
              data: {
                storageKey: stored.storageKey,
                publicUrl: stored.publicUrl,
                originalUrl: ad.creative_image_url,
                fileName: path.basename(relKey),
                mimeType: mime,
                bytes: buf.length,
                width: dims.width,
                height: dims.height,
                sha256: stored.sha256,
                altText: ad.alt_text || advName,
                role: MediaRole.ADVERTISEMENT,
              },
            });
            creativeMediaId = asset.id;
            creativeUrl = asset.publicUrl;
          }
        } catch {
          // non-fatal
        }
      }

      const urlCheck = validateDestinationUrl(ad.target_href);
      const slotMap: Record<string, AdSlotType> = {
        footer: AdSlotType.FOOTER_TOP,
        sidebar: AdSlotType.SIDEBAR_UPPER,
        main: AdSlotType.HOMEPAGE_MAIN_TOP,
      };
      const slot = slotMap[ad.placement_section] ?? AdSlotType.HOMEPAGE_MAIN_TOP;
      const existingPlacement = await prisma.adPlacement.findFirst({
        where: { campaignId: camp.id, slot, title: `${advName} (${ad.ad_id})` },
      });
      if (!existingPlacement) {
        await prisma.adPlacement.create({
          data: {
            campaignId: camp.id,
            slot,
            title: `${advName} (${ad.ad_id})`,
            creativeMediaId,
            creativeUrl,
            altText: ad.alt_text ?? advName,
            destinationUrl: ad.target_href,
            destinationStatus:
              urlCheck.ok && urlCheck.status === "VALID"
                ? DestinationStatus.VALID
                : DestinationStatus.PLACEHOLDER_FLAGGED,
            desktopSize: slot === AdSlotType.SIDEBAR_UPPER ? "300x250" : "728x90",
            mobileSize: "320x100",
            isActive: urlCheck.ok && urlCheck.status === "VALID",
          },
        });
      }
    }

    // 8. Static & Legal Pages
    const staticSpecs: Array<{
      slug: string;
      title: string;
      hindiTitle: string;
      pageType: StaticPageType;
      text: string;
    }> = [
      {
        slug: "about",
        title: "About Us",
        hindiTitle: "हमारे बारे में",
        pageType: StaticPageType.INFO,
        text: bizRaw.pages_content?.about?.text ?? "",
      },
      {
        slug: "contact",
        title: "Contact Us",
        hindiTitle: "संपर्क करें",
        pageType: StaticPageType.INFO,
        text: bizRaw.pages_content?.contact?.text ?? "",
      },
      {
        slug: "advertise",
        title: "Advertise With Us",
        hindiTitle: "हमारे साथ विज्ञापन दें",
        pageType: StaticPageType.INFO,
        text: bizRaw.pages_content?.advertise?.text ?? "",
      },
      {
        slug: "membership",
        title: "Membership",
        hindiTitle: "सदस्य बनें",
        pageType: StaticPageType.LEGAL,
        text: extractCleanMembershipTerms(legalRaw.membership_terms_and_disclosure?.text ?? ""),
      },
      {
        slug: "career",
        title: "Careers",
        hindiTitle: "करियर",
        pageType: StaticPageType.INFO,
        text: bizRaw.pages_content?.career?.text ?? "",
      },
      {
        slug: "privacy",
        title: "Privacy Policy",
        hindiTitle: "गोपनीयता नीति",
        pageType: StaticPageType.LEGAL,
        text: legalRaw.privacy_policy?.text ?? "",
      },
      {
        slug: "terms",
        title: "Terms of Use",
        hindiTitle: "उपयोग की शर्तें",
        pageType: StaticPageType.LEGAL,
        text: legalRaw.terms_of_use?.text ?? "",
      },
      {
        slug: "ads-policy",
        title: "Advertisement Policy",
        hindiTitle: "विज्ञापन नीति",
        pageType: StaticPageType.LEGAL,
        text: legalRaw.advertising_policy?.text ?? "",
      },
      {
        slug: "certification",
        title: "Certificates & Accreditation",
        hindiTitle: "प्रमाणपत्र व मान्यता",
        pageType: StaticPageType.CERTIFICATION,
        text: legalRaw.certification_and_accreditation?.text ?? "",
      },
    ];

    for (const sp of staticSpecs) {
      const bodyHtml = paragraphsToSafeHtml(undefined, sp.text);
      await prisma.staticPage.upsert({
        where: { slug: sp.slug },
        update: {
          title: sp.title,
          hindiTitle: sp.hindiTitle,
          pageType: sp.pageType,
          bodyHtml,
          bodyText: sp.text,
        },
        create: {
          slug: sp.slug,
          title: sp.title,
          hindiTitle: sp.hindiTitle,
          pageType: sp.pageType,
          bodyHtml,
          bodyText: sp.text,
          seoTitle: `${sp.hindiTitle} | Hak Ki Aawaz 24 News`,
        },
      });
      report.legalAndStaticPages.upserted++;
    }

    // 9. Full Media Manifest Backfill (when sampleLimit is omitted, import remaining downloaded assets cleanly)
    if (!options.sampleLimit) {
      try {
        const manifestRaw = await fs.readFile(path.join(root, "media_manifest.csv"), "utf8");
        const rows = parseCsvRows(manifestRaw);
        const roleFromCsv = (roles: string): MediaRole => {
          if (roles.includes("advertisement")) return MediaRole.ADVERTISEMENT;
          if (roles.includes("certificate")) return MediaRole.CERTIFICATION;
          if (roles.includes("brand") || roles.includes("logo") || roles.includes("favicon")) return MediaRole.BRAND;
          if (roles.includes("video")) return MediaRole.VIDEO_THUMBNAIL;
          if (roles.includes("article")) return MediaRole.ARTICLE_FEATURED;
          return MediaRole.GENERAL;
        };
        const existingMediaKeys = new Set(
          (await prisma.mediaAsset.findMany({ select: { storageKey: true } })).map((m) => m.storageKey)
        );
        for (const r of rows) {
          const lp = (r.local_path || "").trim();
          if (!lp || r.download_status !== "downloaded") continue;
          const relKey = lp.replace(/^media[\\/]/, "").replace(/\\/g, "/");
          if (existingMediaKeys.has(relKey)) {
            report.media.skipped++;
            continue;
          }
          try {
            const buf = await fs.readFile(path.resolve(root, lp));
            const mime = (r.content_type || "image/webp").trim();
            const stored = await storage.put(relKey, buf, mime);
            const dims = extractImageDimensions(buf, mime);
            await prisma.mediaAsset.create({
              data: {
                storageKey: stored.storageKey,
                publicUrl: stored.publicUrl,
                originalUrl: r.original_url || null,
                fileName: path.basename(relKey),
                mimeType: mime,
                bytes: buf.length,
                width: dims.width,
                height: dims.height,
                sha256: stored.sha256,
                altText: r.notes || path.basename(relKey),
                role: roleFromCsv(r.asset_roles || ""),
              },
            });
            existingMediaKeys.add(relKey);
            report.media.totalCopied++;
          } catch (err) {
            report.errors.push(`Manifest media ${lp}: ${err instanceof Error ? err.message : String(err)}`);
          }
        }
      } catch (err) {
        report.errors.push(`media_manifest.csv read error: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    await prisma.importJob.update({
      where: { id: job.id },
      data: {
        status: "COMPLETED",
        insertedCount: report.articles.inserted,
        updatedCount: report.articles.updated,
        skippedCount: report.articles.skipped,
        errorCount: report.errors.length,
        reportJson: JSON.parse(JSON.stringify(report)),
        finishedAt: new Date(),
      },
    });
    return report;
  } catch (err) {
    await prisma.importJob.update({
      where: { id: job.id },
      data: {
        status: "FAILED",
        errorCount: report.errors.length + 1,
        reportJson: JSON.parse(
          JSON.stringify({
            ...report,
            fatal: err instanceof Error ? err.message : String(err),
          })
        ),
        finishedAt: new Date(),
      },
    });
    throw err;
  }
}

export async function verifySha256(filePath: string): Promise<string> {
  const buf = await fs.readFile(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}
