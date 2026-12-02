import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/security/session";
import { hasPermission, PERMISSIONS } from "@/lib/security/rbac";
import { ArticleEditorForm } from "@/components/admin/ArticleEditorForm";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, article, categories, regions, authors, reporters, mediaOptions] = await Promise.all([
    getCurrentUser(),
    prisma.article.findUnique({
      where: { id },
      include: {
        translations: true,
        revisions: {
          orderBy: { revisionNo: "desc" },
          take: 10,
          include: { editedBy: { select: { name: true } } },
        },
      },
    }),
    prisma.category.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { sortOrder: "asc" } }),
    prisma.region.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { sortOrder: "asc" } }),
    prisma.author.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.reporter.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.mediaAsset.findMany({ select: { id: true, fileName: true, publicUrl: true }, orderBy: { createdAt: "desc" }, take: 80 }),
  ]);

  if (!article) notFound();

  const enTrans = article.translations.find((t) => t.language === "EN");
  const canPublish = Boolean(
    user && hasPermission(user.roleCode, PERMISSIONS.ARTICLES_PUBLISH, user.permissions)
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Edit Article</h1>
      <ArticleEditorForm
        mode="edit"
        articleId={article.id}
        initialData={{
          slug: article.slug,
          status: article.status,
          primaryLanguage: article.primaryLanguage,
          headline: article.headline,
          subheadline: article.subheadline || "",
          summary: article.summary || "",
          bodyHtml: article.bodyHtml,
          featuredImageId: article.featuredImageId || "",
          imageCaption: article.imageCaption || "",
          imageCredit: article.imageCredit || "",
          videoEmbedUrl: article.videoEmbedUrl || "",
          categoryId: article.categoryId,
          regionId: article.regionId || "",
          authorId: article.authorId,
          reporterId: article.reporterId || "",
          isBreaking: article.isBreaking,
          isFeatured: article.isFeatured,
          isEditorsPick: article.isEditorsPick,
          seoTitle: article.seoTitle || "",
          seoDescription: article.seoDescription || "",
          seoKeywords: article.seoKeywords || "",
          canonicalUrl: article.canonicalUrl || "",
          scheduledAt: article.scheduledAt ? article.scheduledAt.toISOString().slice(0, 16) : "",
          enHeadline: enTrans?.headline || "",
          enSummary: enTrans?.summary || "",
          enBodyHtml: enTrans?.bodyHtml || "",
        }}
        categories={categories}
        regions={regions}
        authors={authors}
        reporters={reporters}
        mediaOptions={mediaOptions}
        revisions={article.revisions.map((r) => ({
          id: r.id,
          revisionNo: r.revisionNo,
          status: r.status,
          headline: r.headline,
          createdAt: r.createdAt.toISOString(),
          editedBy: r.editedBy,
        }))}
        canPublish={canPublish}
      />
    </div>
  );
}
