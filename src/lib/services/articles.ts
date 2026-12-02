import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sanitizeArticleHtml, stripHtmlToText } from "@/lib/security/sanitize";
import { writeAuditLog } from "@/lib/security/audit";
import { revalidatePath } from "next/cache";

export const ALLOWED_TRANSITIONS: Record<ArticleStatus, ArticleStatus[]> = {
  DRAFT: [ArticleStatus.DRAFT, ArticleStatus.IN_REVIEW, ArticleStatus.ARCHIVED],
  IN_REVIEW: [ArticleStatus.DRAFT, ArticleStatus.IN_REVIEW, ArticleStatus.APPROVED, ArticleStatus.PUBLISHED, ArticleStatus.ARCHIVED],
  APPROVED: [ArticleStatus.APPROVED, ArticleStatus.SCHEDULED, ArticleStatus.PUBLISHED, ArticleStatus.DRAFT, ArticleStatus.ARCHIVED],
  SCHEDULED: [ArticleStatus.SCHEDULED, ArticleStatus.PUBLISHED, ArticleStatus.DRAFT, ArticleStatus.ARCHIVED],
  PUBLISHED: [ArticleStatus.PUBLISHED, ArticleStatus.DRAFT, ArticleStatus.ARCHIVED],
  ARCHIVED: [ArticleStatus.ARCHIVED, ArticleStatus.DRAFT],
};

export function canTransitionStatus(
  from: ArticleStatus,
  to: ArticleStatus,
  canPublish: boolean
): boolean {
  if (from === to) return true;
  if (
    (to === ArticleStatus.PUBLISHED ||
      to === ArticleStatus.APPROVED ||
      to === ArticleStatus.SCHEDULED) &&
    !canPublish
  ) {
    return false;
  }
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function safeRevalidatePublic(slug?: string, categorySlug?: string) {
  try {
    revalidatePath("/");
    revalidatePath("/latest");
    revalidatePath("/breaking");
    revalidatePath("/sitemap.xml");
    revalidatePath("/news-sitemap.xml");
    revalidatePath("/rss.xml");
    if (slug) revalidatePath(`/article/${slug}`);
    if (categorySlug) revalidatePath(`/category/${categorySlug}`);
  } catch {
    // No-op outside Next.js request lifecycle (e.g. unit tests / CLI scripts)
  }
}

export async function createArticleWithRevision(params: {
  input: {
    slug: string;
    status: ArticleStatus;
    primaryLanguage: "HI" | "EN";
    headline: string;
    subheadline?: string | null;
    summary?: string | null;
    bodyHtml: string;
    featuredImageId?: string | null;
    imageCaption?: string | null;
    imageCredit?: string | null;
    videoEmbedUrl?: string | null;
    categoryId: string;
    regionId?: string | null;
    authorId: string;
    reporterId?: string | null;
    tagIds?: string[];
    relatedArticleIds?: string[];
    isBreaking?: boolean;
    isFeatured?: boolean;
    isEditorsPick?: boolean;
    seoTitle?: string | null;
    seoDescription?: string | null;
    seoKeywords?: string | null;
    canonicalUrl?: string | null;
    ogTitle?: string | null;
    ogDescription?: string | null;
    ogImageUrl?: string | null;
    scheduledAt?: string | null;
    translationEn?: {
      headline: string;
      subheadline?: string | null;
      summary?: string | null;
      bodyHtml: string;
      seoTitle?: string | null;
      seoDescription?: string | null;
    } | null;
  };
  actorUserId: string;
  ipAddress?: string | null;
}) {
  const cleanHtml = sanitizeArticleHtml(params.input.bodyHtml);
  const bodyText = stripHtmlToText(cleanHtml);
  const publishedAt =
    params.input.status === ArticleStatus.PUBLISHED ? new Date() : null;

  const article = await prisma.article.create({
    data: {
      slug: params.input.slug,
      status: params.input.status,
      primaryLanguage: params.input.primaryLanguage,
      headline: params.input.headline.trim(),
      subheadline: params.input.subheadline?.trim() || null,
      summary: params.input.summary?.trim() || null,
      bodyHtml: cleanHtml,
      bodyText,
      featuredImageId: params.input.featuredImageId || null,
      imageCaption: params.input.imageCaption?.trim() || null,
      imageCredit: params.input.imageCredit?.trim() || null,
      videoEmbedUrl: params.input.videoEmbedUrl?.trim() || null,
      categoryId: params.input.categoryId,
      regionId: params.input.regionId || null,
      authorId: params.input.authorId,
      reporterId: params.input.reporterId || null,
      isBreaking: Boolean(params.input.isBreaking),
      isFeatured: Boolean(params.input.isFeatured),
      isEditorsPick: Boolean(params.input.isEditorsPick),
      seoTitle: params.input.seoTitle?.trim() || params.input.headline.trim(),
      seoDescription:
        params.input.seoDescription?.trim() || params.input.summary?.trim() || null,
      seoKeywords: params.input.seoKeywords?.trim() || null,
      canonicalUrl:
        params.input.canonicalUrl?.trim() || `/article/${params.input.slug}`,
      ogTitle: params.input.ogTitle?.trim() || params.input.headline.trim(),
      ogDescription:
        params.input.ogDescription?.trim() || params.input.summary?.trim() || null,
      ogImageUrl: params.input.ogImageUrl?.trim() || null,
      scheduledAt: params.input.scheduledAt
        ? new Date(params.input.scheduledAt)
        : null,
      publishedAt,
      revisions: {
        create: {
          revisionNo: 1,
          status: params.input.status,
          headline: params.input.headline.trim(),
          summary: params.input.summary?.trim() || null,
          bodyHtml: cleanHtml,
          editedById: params.actorUserId,
        },
      },
      ...(params.input.tagIds && params.input.tagIds.length > 0
        ? {
            tags: {
              create: params.input.tagIds.map((tagId) => ({ tagId })),
            },
          }
        : {}),
      ...(params.input.translationEn
        ? {
            translations: {
              create: {
                language: "EN",
                headline: params.input.translationEn.headline.trim(),
                subheadline: params.input.translationEn.subheadline?.trim() || null,
                summary: params.input.translationEn.summary?.trim() || null,
                bodyHtml: sanitizeArticleHtml(params.input.translationEn.bodyHtml),
                bodyText: stripHtmlToText(params.input.translationEn.bodyHtml),
                seoTitle: params.input.translationEn.seoTitle?.trim() || null,
                seoDescription:
                  params.input.translationEn.seoDescription?.trim() || null,
              },
            },
          }
        : {}),
    },
    include: { category: true },
  });

  await writeAuditLog({
    actorUserId: params.actorUserId,
    action: "article.create",
    entityType: "Article",
    entityId: article.id,
    ipAddress: params.ipAddress,
    details: { slug: article.slug, status: article.status },
  });

  if (article.status === ArticleStatus.PUBLISHED) {
    safeRevalidatePublic(article.slug, article.category.slug);
  }
  return article;
}
