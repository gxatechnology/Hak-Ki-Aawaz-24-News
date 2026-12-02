import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { articleInputSchema } from "@/lib/validation/schemas";
import { createArticleWithRevision } from "@/lib/services/articles";
import { ArticleStatus } from "@prisma/client";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(PERMISSIONS.ARTICLES_READ);
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q")?.trim() || "";
    const status = searchParams.get("status") as ArticleStatus | null;
    const categoryId = searchParams.get("categoryId")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || "20")));

    const where = {
      ...(status && Object.values(ArticleStatus).includes(status) ? { status } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(q
        ? {
            OR: [
              { headline: { contains: q, mode: "insensitive" as const } },
              { slug: { contains: q, mode: "insensitive" as const } },
              { bodyText: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.article.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          author: { select: { id: true, name: true } },
          featuredImage: { select: { id: true, publicUrl: true } },
        },
        orderBy: { updatedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.article.count({ where }),
    ]);

    return NextResponse.json({
      items,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.ARTICLES_CREATE);
    const body = await req.json();
    const parsed = articleInputSchema.parse(body);

    // Reporters cannot self-publish
    const canPublish = user.permissions.includes(PERMISSIONS.ARTICLES_PUBLISH) || user.roleCode === "SUPER_ADMIN";
    const status =
      !canPublish &&
      (parsed.status === ArticleStatus.PUBLISHED ||
        parsed.status === ArticleStatus.APPROVED ||
        parsed.status === ArticleStatus.SCHEDULED)
        ? ArticleStatus.IN_REVIEW
        : parsed.status;

    const existing = await prisma.article.findUnique({ where: { slug: parsed.slug } });
    if (existing) {
      return NextResponse.json({ error: "An article with this slug already exists" }, { status: 409 });
    }

    const article = await createArticleWithRevision({
      input: { ...parsed, status },
      actorUserId: user.id,
      ipAddress: req.headers.get("x-forwarded-for") || "local",
    });

    return NextResponse.json({ article }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
