import React from "react";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/security/session";
import { hasPermission, PERMISSIONS } from "@/lib/security/rbac";
import { ArticleEditorForm } from "@/components/admin/ArticleEditorForm";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const [user, categories, regions, authors, reporters, mediaOptions] = await Promise.all([
    getCurrentUser(),
    prisma.category.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { sortOrder: "asc" } }),
    prisma.region.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { sortOrder: "asc" } }),
    prisma.author.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.reporter.findMany({ where: { isActive: true }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.mediaAsset.findMany({ select: { id: true, fileName: true, publicUrl: true }, orderBy: { createdAt: "desc" }, take: 80 }),
  ]);

  const canPublish = Boolean(
    user && hasPermission(user.roleCode, PERMISSIONS.ARTICLES_PUBLISH, user.permissions)
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Create New Article</h1>
      <ArticleEditorForm
        mode="create"
        categories={categories}
        regions={regions}
        authors={authors}
        reporters={reporters}
        mediaOptions={mediaOptions}
        canPublish={canPublish}
      />
    </div>
  );
}
