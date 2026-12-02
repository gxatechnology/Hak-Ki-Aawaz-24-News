import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArticleStatus, AdSlotType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";
import { ArticleCard, formatHindiDate } from "@/components/public/ArticleCard";
import { AdBannerSlot } from "@/components/public/AdBannerSlot";
import { CopyArticleLinkButton } from "@/components/public/CopyArticleLinkButton";
import { ARTICLE_CARD_SELECT } from "@/lib/services/public-data";
import { resolveRedirectOrNotFound } from "@/lib/services/redirects";
import { getServerUiLocale } from "@/lib/i18n/server-locale";
import { pickLocalizedName } from "@/lib/i18n/taxonomy";
import { Calendar, Eye, User, Tag as TagIcon, Share2, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

async function getArticleBySlug(slug: string) {
  return prisma.article.findUnique({
    where: { slug },
    include: {
      category: { include: { parent: true } },
      region: true,
      author: true,
      reporter: true,
      featuredImage: true,
      galleryImages: { include: { mediaAsset: true }, orderBy: { sortOrder: "asc" } },
      tags: { include: { tag: true } },
      translations: true,
      relatedFrom: {
        include: {
          targetArticle: { select: ARTICLE_CARD_SELECT },
        },
      },
    },
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article || article.status !== ArticleStatus.PUBLISHED) {
    return { title: "Article Not Found" };
  }
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const canonical = article.canonicalUrl?.startsWith("http")
    ? article.canonicalUrl
    : `${siteUrl}/article/${article.slug}`;
  const ogImg = article.featuredImage?.publicUrl
    ? `${siteUrl}${article.featuredImage.publicUrl}`
    : `${siteUrl}/brand/og-image.png`;

  return {
    title: article.seoTitle || article.headline,
    description: article.seoDescription || article.summary || undefined,
    keywords: article.seoKeywords || undefined,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: article.ogTitle || article.headline,
      description: article.ogDescription || article.summary || undefined,
      publishedTime: article.publishedAt?.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      images: [{ url: ogImg }],
    },
    twitter: {
      card: "summary_large_image",
      title: article.headline,
      description: article.summary || undefined,
      images: [ogImg],
    },
  };
}

export default async function ArticlePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const article = await getArticleBySlug(slug);

  if (!article || article.status !== ArticleStatus.PUBLISHED) {
    await resolveRedirectOrNotFound(`/article/${slug}`);
    return null;
  }

  // Increment view count safely
  await prisma.article.update({
    where: { id: article.id },
    data: { viewsCount: { increment: 1 } },
  });

  const enTranslation = article.translations.find((t) => t.language === "EN");
  const showEnglish = sp.lang === "en" && Boolean(enTranslation);

  const displayHeadline = showEnglish ? enTranslation!.headline : article.headline;
  const displaySubheadline = showEnglish ? enTranslation!.subheadline : article.subheadline;
  const displaySummary = showEnglish ? enTranslation!.summary : article.summary;
  const displayBodyHtml = showEnglish ? enTranslation!.bodyHtml : article.bodyHtml;

  const locale = await getServerUiLocale();
  const [relatedFallback, latestNews, sidebarAds] = await Promise.all([
    prisma.article.findMany({
      where: {
        status: ArticleStatus.PUBLISHED,
        categoryId: article.categoryId,
        id: { not: article.id },
      },
      select: ARTICLE_CARD_SELECT,
      orderBy: { publishedAt: "desc" },
      take: 4,
    }),
    prisma.article.findMany({
      where: { status: ArticleStatus.PUBLISHED, id: { not: article.id } },
      select: ARTICLE_CARD_SELECT,
      orderBy: { publishedAt: "desc" },
      take: 5,
    }),
    prisma.adPlacement.findMany({
      where: {
        isActive: true,
        destinationStatus: "VALID",
        slot: { in: [AdSlotType.SIDEBAR_UPPER, AdSlotType.ARTICLE_INLINE] },
      },
      include: { campaign: { include: { advertiser: true } }, creativeMedia: true },
    }),
  ]);

  const relatedArticles =
    article.relatedFrom.length > 0
      ? article.relatedFrom.map((r) => r.targetArticle)
      : relatedFallback;

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const articleUrl = `${siteUrl}/article/${article.slug}`;

  const newsJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: displayHeadline,
    description: displaySummary || undefined,
    datePublished: article.publishedAt?.toISOString(),
    dateModified: article.updatedAt.toISOString(),
    inLanguage: showEnglish ? "en-IN" : "hi-IN",
    articleSection: article.category.name,
    author: {
      "@type": "Person",
      name: article.author.name,
      url: `${siteUrl}/author/${article.author.slug}`,
    },
    publisher: {
      "@type": "NewsMediaOrganization",
      name: "Hak Ki Aawaz 24 News",
      url: siteUrl,
      logo: { "@type": "ImageObject", url: `${siteUrl}/icon.png` },
    },
    mainEntityOfPage: articleUrl,
    ...(article.featuredImage?.publicUrl
      ? { image: [`${siteUrl}${article.featuredImage.publicUrl}`] }
      : {}),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: article.category.name,
        item: `${siteUrl}/category/${article.category.slug}`,
      },
      { "@type": "ListItem", position: 3, name: displayHeadline, item: articleUrl },
    ],
  };

  const shareText = encodeURIComponent(`${displayHeadline} ${articleUrl}`);

  return (
    <PublicShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(newsJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
        <Link href="/" className="hover:text-[var(--accent-crimson)]">
          {locale === "hi" ? "होम" : "Home"}
        </Link>
        <span>/</span>
        {article.category.parent && (
          <>
            <Link href={`/category/${article.category.parent.slug}`} className="hover:text-[var(--accent-crimson)]">
              {pickLocalizedName(article.category.parent, locale)}
            </Link>
            <span>/</span>
          </>
        )}
        <Link href={`/category/${article.category.slug}`} className="font-semibold text-[var(--accent-crimson)] hover:underline">
          {pickLocalizedName(article.category, locale)}
        </Link>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <article className="lg:col-span-8">
          <header>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Link
                href={`/category/${article.category.slug}`}
                className="rounded bg-[var(--accent-crimson)] px-2.5 py-0.5 text-xs font-bold tracking-wider text-white"
              >
                {pickLocalizedName(article.category, locale)}
              </Link>
              {enTranslation && (
                <div className="ml-auto inline-flex rounded border border-[var(--border-hairline)] text-xs font-semibold">
                  <Link
                    href={`/article/${article.slug}`}
                    className={`px-2.5 py-0.5 ${!showEnglish ? "bg-[var(--accent-crimson)] text-white" : ""}`}
                  >
                    हिंदी
                  </Link>
                  <Link
                    href={`/article/${article.slug}?lang=en`}
                    className={`px-2.5 py-0.5 ${showEnglish ? "bg-[var(--accent-crimson)] text-white" : ""}`}
                  >
                    English
                  </Link>
                </div>
              )}
            </div>

            <h1 className="text-2xl font-extrabold leading-tight text-[var(--text-primary)] sm:text-4xl">
              {displayHeadline}
            </h1>
            {displaySubheadline && (
              <p className="mt-2 text-lg font-medium text-[var(--text-secondary)]">
                {displaySubheadline}
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-4 border-y border-[var(--border-hairline)] py-2.5 text-xs text-[var(--text-muted)]">
              <Link
                href={`/author/${article.author.slug}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)] hover:text-[var(--accent-crimson)]"
              >
                <User className="h-3.5 w-3.5" aria-hidden="true" />
                {article.author.name}
              </Link>
              {article.reporter && article.reporter.name !== article.author.name && (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-crimson)]" aria-hidden="true" />
                  रिपोर्टर: {article.reporter.name}
                </span>
              )}
              {article.publishedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  प्रकाशित: {formatHindiDate(article.publishedAt)}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                अपडेटेड: {formatHindiDate(article.updatedAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {article.viewsCount + 1} बार पढ़ा गया
              </span>
            </div>
          </header>

          {article.featuredImage?.publicUrl && (
            <figure className="mt-5 overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
              <img
                src={article.featuredImage.publicUrl}
                alt={article.featuredImage.altText || displayHeadline}
                width={article.featuredImage.width || 1200}
                height={article.featuredImage.height || 675}
                loading="eager"
                fetchPriority="high"
                className="aspect-[16/9] w-full object-cover object-top"
              />
              {(article.imageCaption || article.imageCredit) && (
                <figcaption className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-muted)]">
                  {article.imageCaption} {article.imageCredit ? `· फ़ोटो क्रेडिट: ${article.imageCredit}` : ""}
                </figcaption>
              )}
            </figure>
          )}

          {displaySummary && (
            <p className="mt-6 border-l-4 border-[var(--accent-crimson)] bg-[var(--bg-subtle)] p-4 font-editorial text-base font-semibold leading-relaxed text-[var(--text-primary)]">
              {displaySummary}
            </p>
          )}

          <div
            className="article-prose mt-6"
            dangerouslySetInnerHTML={{ __html: displayBodyHtml }}
          />

          {/* Gallery images if present */}
          {article.galleryImages.length > 0 && (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {article.galleryImages.map((g) => (
                <figure key={g.id} className="overflow-hidden rounded-lg border border-[var(--border-hairline)]">
                  <img
                    src={g.mediaAsset.publicUrl}
                    alt={g.caption || g.mediaAsset.altText || displayHeadline}
                    loading="lazy"
                    className="aspect-[16/9] w-full object-cover"
                  />
                  {(g.caption || g.credit) && (
                    <figcaption className="p-2 text-xs text-[var(--text-muted)]">
                      {g.caption} {g.credit ? `(${g.credit})` : ""}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          )}

          {/* Tags */}
          {article.tags.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <TagIcon className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              {article.tags.map(({ tag }) => (
                <Link
                  key={tag.id}
                  href={`/search?q=${encodeURIComponent(tag.name)}`}
                  className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1 text-xs font-medium hover:border-[var(--accent-crimson)]"
                >
                  #{tag.name}
                </Link>
              ))}
            </div>
          )}

          {/* Share Bar */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-[var(--border-hairline)] pt-5">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
              <Share2 className="h-4 w-4" aria-hidden="true" />
              शेयर करें:
            </span>
            <a
              href={`https://wa.me/?text=${shareText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              WhatsApp
            </a>
            <a
              href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(articleUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Facebook
            </a>
            <a
              href={`https://twitter.com/intent/tweet?text=${shareText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              X
            </a>
            <CopyArticleLinkButton url={articleUrl} />
          </div>
        </article>

        {/* Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <AdBannerSlot ads={sidebarAds} variant="sidebar" />

          <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <h2 className="mb-3 border-b-2 border-[var(--accent-crimson)] pb-2 text-sm font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
              {locale === "hi" ? "संबंधित खबरें · Related News" : "Related News"}
            </h2>
            <div className="space-y-3">
              {relatedArticles.map((rel) => (
                <ArticleCard key={rel.id} article={rel} variant="compact" locale={locale} />
              ))}
            </div>
          </div>

          <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <h2 className="mb-3 border-b-2 border-[var(--brand-navy)] pb-2 text-sm font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
              {locale === "hi" ? "ताज़ा खबरें · Latest News" : "Latest News"}
            </h2>
            <div className="space-y-3">
              {latestNews.map((item) => (
                <ArticleCard key={item.id} article={item} variant="compact" locale={locale} />
              ))}
            </div>
          </div>
        </aside>
      </div>
    </PublicShell>
  );
}
