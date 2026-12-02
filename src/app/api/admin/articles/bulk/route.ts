import { NextRequest, NextResponse } from "next/server";
import { ArticleStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS, hasPermission } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { writeAuditLog } from "@/lib/security/audit";
import { safeRevalidatePublic } from "@/lib/services/articles";

const bulkSchema = z.object({
  ids: z.array(z.string().min(1)).min(1).max(50),
  action: z.enum([
    "publish",
    "archive",
    "breaking_on",
    "breaking_off",
    "featured_on",
    "featured_off",
    "hard_delete",
  ]),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { ids, action } = bulkSchema.parse(body);

    const requiredPerm =
      action === "hard_delete" || action === "archive"
        ? PERMISSIONS.ARTICLES_DELETE
        : action === "publish"
        ? PERMISSIONS.ARTICLES_PUBLISH
        : PERMISSIONS.ARTICLES_EDIT_ANY;

    const user = await requireAuth(requiredPerm);
    if (!hasPermission(user.roleCode, requiredPerm, user.permissions)) {
      return NextResponse.json({ error: "Forbidden for bulk operation" }, { status: 403 });
    }

    let affected = 0;
    if (action === "publish") {
      const res = await prisma.article.updateMany({
        where: { id: { in: ids } },
        data: { status: ArticleStatus.PUBLISHED, publishedAt: new Date() },
      });
      affected = res.count;
    } else if (action === "archive") {
      const res = await prisma.article.updateMany({
        where: { id: { in: ids } },
        data: { status: ArticleStatus.ARCHIVED },
      });
      affected = res.count;
    } else if (action === "breaking_on" || action === "breaking_off") {
      const res = await prisma.article.updateMany({
        where: { id: { in: ids } },
        data: { isBreaking: action === "breaking_on" },
      });
      affected = res.count;
    } else if (action === "featured_on" || action === "featured_off") {
      const res = await prisma.article.updateMany({
        where: { id: { in: ids } },
        data: { isFeatured: action === "featured_on" },
      });
      affected = res.count;
    } else if (action === "hard_delete") {
      await prisma.$transaction(async (tx) => {
        await tx.breakingNewsItem.deleteMany({ where: { articleId: { in: ids } } });
        await tx.articleTag.deleteMany({ where: { articleId: { in: ids } } });
        await tx.articleTranslation.deleteMany({ where: { articleId: { in: ids } } });
        await tx.articleRevision.deleteMany({ where: { articleId: { in: ids } } });
        const del = await tx.article.deleteMany({ where: { id: { in: ids } } });
        affected = del.count;
      });
    }

    await writeAuditLog({
      actorUserId: user.id,
      action: `articles.bulk_${action}`,
      entityType: "Article",
      details: { count: affected, ids },
    });
    safeRevalidatePublic();

    return NextResponse.json({ ok: true, affected });
  } catch (err) {
    return handleApiError(err);
  }
}
