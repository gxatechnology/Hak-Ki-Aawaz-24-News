import { NextRequest, NextResponse } from "next/server";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS, hasPermission } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { articleInputSchema } from "@/lib/validation/schemas";
import { sanitizeArticleHtml, stripHtmlToText } from "@/lib/security/sanitize";
import { canTransitionStatus, safeRevalidatePublic } from "@/lib/services/articles";
import { writeAuditLog } from "@/lib/security/audit";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAuth(PERMISSIONS.ARTICLES_READ);
    const { id } = await context.params;
    const article = await prisma.article.findUnique({
      where: { id },
      include: {
        category: true,
        region: true,
        author: true,
        reporter: true,
        featuredImage: true,
        translations: true,
        tags: { include: { tag: true } },
        revisions: {
          orderBy: { revisionNo: "desc" },
          take: 15,
          include: { editedBy: { select: { id: true, name: true, email: true } } },
        },
      },
    });
    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    return NextResponse.json({ article });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(PERMISSIONS.ARTICLES_EDIT_OWN);
    const { id } = await context.params;
    const existing = await prisma.article.findUnique({
      where: { id },
      include: { author: true, category: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const canEditAny = hasPermission(user.roleCode, PERMISSIONS.ARTICLES_EDIT_ANY, user.permissions);
    if (!canEditAny && existing.author.userId !== user.id) {
      return NextResponse.json({ error: "You can only edit your own articles" }, { status: 403 });
    }

    const body = await req.json();
    const parsed = articleInputSchema.partial().parse(body);

    const canPublish = hasPermission(user.roleCode, PERMISSIONS.ARTICLES_PUBLISH, user.permissions);
    const nextStatus = parsed.status ?? existing.status;
    if (!canTransitionStatus(existing.status, nextStatus, canPublish)) {
      return NextResponse.json(
        { error: `Status transition ${existing.status} -> ${nextStatus} is not permitted for your role` },
        { status: 403 }
      );
    }

    const cleanHtml = parsed.bodyHtml
      ? sanitizeArticleHtml(parsed.bodyHtml)
      : existing.bodyHtml;
    const bodyText = parsed.bodyHtml ? stripHtmlToText(cleanHtml) : existing.bodyText;

    const latestRev = await prisma.articleRevision.findFirst({
      where: { articleId: id },
      orderBy: { revisionNo: "desc" },
    });
    const nextRevNo = (latestRev?.revisionNo ?? 0) + 1;

    const publishedAt =
      nextStatus === ArticleStatus.PUBLISHED && !existing.publishedAt
        ? new Date()
        : existing.publishedAt;

    const updated = await prisma.article.update({
      where: { id },
      data: {
        slug: parsed.slug ?? existing.slug,
        status: nextStatus,
        primaryLanguage: parsed.primaryLanguage ?? existing.primaryLanguage,
        headline: parsed.headline?.trim() ?? existing.headline,
        subheadline:
          parsed.subheadline !== undefined ? parsed.subheadline?.trim() || null : existing.subheadline,
        summary: parsed.summary !== undefined ? parsed.summary?.trim() || null : existing.summary,
        bodyHtml: cleanHtml,
        bodyText,
        featuredImageId:
          parsed.featuredImageId !== undefined ? parsed.featuredImageId || null : existing.featuredImageId,
        imageCaption:
          parsed.imageCaption !== undefined ? parsed.imageCaption?.trim() || null : existing.imageCaption,
        imageCredit:
          parsed.imageCredit !== undefined ? parsed.imageCredit?.trim() || null : existing.imageCredit,
        videoEmbedUrl:
          parsed.videoEmbedUrl !== undefined ? parsed.videoEmbedUrl?.trim() || null : existing.videoEmbedUrl,
        categoryId: parsed.categoryId ?? existing.categoryId,
        regionId: parsed.regionId !== undefined ? parsed.regionId || null : existing.regionId,
        authorId: parsed.authorId ?? existing.authorId,
        reporterId: parsed.reporterId !== undefined ? parsed.reporterId || null : existing.reporterId,
        isBreaking: parsed.isBreaking ?? existing.isBreaking,
        isFeatured: parsed.isFeatured ?? existing.isFeatured,
        isEditorsPick: parsed.isEditorsPick ?? existing.isEditorsPick,
        seoTitle: parsed.seoTitle !== undefined ? parsed.seoTitle?.trim() || null : existing.seoTitle,
        seoDescription:
          parsed.seoDescription !== undefined ? parsed.seoDescription?.trim() || null : existing.seoDescription,
        seoKeywords:
          parsed.seoKeywords !== undefined ? parsed.seoKeywords?.trim() || null : existing.seoKeywords,
        canonicalUrl:
          parsed.canonicalUrl !== undefined ? parsed.canonicalUrl?.trim() || null : existing.canonicalUrl,
        ogTitle: parsed.ogTitle !== undefined ? parsed.ogTitle?.trim() || null : existing.ogTitle,
        ogDescription:
          parsed.ogDescription !== undefined ? parsed.ogDescription?.trim() || null : existing.ogDescription,
        ogImageUrl:
          parsed.ogImageUrl !== undefined ? parsed.ogImageUrl?.trim() || null : existing.ogImageUrl,
        scheduledAt:
          parsed.scheduledAt !== undefined
            ? parsed.scheduledAt
              ? new Date(parsed.scheduledAt)
              : null
            : existing.scheduledAt,
        publishedAt,
        revisions: {
          create: {
            revisionNo: nextRevNo,
            status: nextStatus,
            headline: parsed.headline?.trim() ?? existing.headline,
            summary: parsed.summary !== undefined ? parsed.summary?.trim() || null : existing.summary,
            bodyHtml: cleanHtml,
            editedById: user.id,
          },
        },
      },
      include: { category: true },
    });

    if (parsed.tagIds) {
      await prisma.articleTag.deleteMany({ where: { articleId: id } });
      if (parsed.tagIds.length > 0) {
        await prisma.articleTag.createMany({
          data: parsed.tagIds.map((tagId) => ({ articleId: id, tagId })),
        });
      }
    }

    if (parsed.translationEn) {
      const enHtml = sanitizeArticleHtml(parsed.translationEn.bodyHtml);
      await prisma.articleTranslation.upsert({
        where: { articleId_language: { articleId: id, language: "EN" } },
        update: {
          headline: parsed.translationEn.headline.trim(),
          subheadline: parsed.translationEn.subheadline?.trim() || null,
          summary: parsed.translationEn.summary?.trim() || null,
          bodyHtml: enHtml,
          bodyText: stripHtmlToText(enHtml),
          seoTitle: parsed.translationEn.seoTitle?.trim() || null,
          seoDescription: parsed.translationEn.seoDescription?.trim() || null,
        },
        create: {
          articleId: id,
          language: "EN",
          headline: parsed.translationEn.headline.trim(),
          subheadline: parsed.translationEn.subheadline?.trim() || null,
          summary: parsed.translationEn.summary?.trim() || null,
          bodyHtml: enHtml,
          bodyText: stripHtmlToText(enHtml),
          seoTitle: parsed.translationEn.seoTitle?.trim() || null,
          seoDescription: parsed.translationEn.seoDescription?.trim() || null,
        },
      });
    }

    await writeAuditLog({
      actorUserId: user.id,
      action:
        nextStatus === ArticleStatus.PUBLISHED && existing.status !== ArticleStatus.PUBLISHED
          ? "article.publish"
          : "article.update",
      entityType: "Article",
      entityId: id,
      ipAddress: req.headers.get("x-forwarded-for") || "local",
      details: { slug: updated.slug, from: existing.status, to: nextStatus, revisionNo: nextRevNo },
    });

    safeRevalidatePublic(updated.slug, updated.category.slug);
    return NextResponse.json({ article: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(PERMISSIONS.ARTICLES_DELETE);
    const { id } = await context.params;
    const existing = await prisma.article.findUnique({
      where: { id },
      include: { category: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }
    const hard = new URL(req.url).searchParams.get("hard") === "true";
    if (hard) {
      await prisma.$transaction(async (tx) => {
        await tx.breakingNewsItem.deleteMany({ where: { articleId: id } });
        await tx.articleTag.deleteMany({ where: { articleId: id } });
        await tx.articleTranslation.deleteMany({ where: { articleId: id } });
        await tx.articleRevision.deleteMany({ where: { articleId: id } });
        await tx.article.delete({ where: { id } });
      });
      await writeAuditLog({
        actorUserId: user.id,
        action: "article.delete_hard",
        entityType: "Article",
        entityId: id,
        ipAddress: req.headers.get("x-forwarded-for") || "local",
        details: { slug: existing.slug },
      });
      safeRevalidatePublic(existing.slug, existing.category.slug);
      return NextResponse.json({ deleted: true, id });
    }

    // Archive safely instead of hard-deleting historical news by default
    const archived = await prisma.article.update({
      where: { id },
      data: { status: ArticleStatus.ARCHIVED },
    });
    await writeAuditLog({
      actorUserId: user.id,
      action: "article.archive",
      entityType: "Article",
      entityId: id,
      ipAddress: req.headers.get("x-forwarded-for") || "local",
      details: { slug: existing.slug },
    });
    safeRevalidatePublic(existing.slug, existing.category.slug);
    return NextResponse.json({ article: archived });
  } catch (err) {
    return handleApiError(err);
  }
}
