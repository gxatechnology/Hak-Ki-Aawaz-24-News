import { NextResponse } from "next/server";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";

export async function GET() {
  try {
    await requireAuth(PERMISSIONS.DASHBOARD_VIEW);
    const [
      totalArticles,
      publishedArticles,
      draftArticles,
      inReviewArticles,
      scheduledArticles,
      totalCategories,
      activeBreaking,
      activeAds,
      flaggedAds,
      videosCount,
      mediaCount,
      pendingSubmissions,
      recentArticles,
      recentAuditLogs,
    ] = await Promise.all([
      prisma.article.count(),
      prisma.article.count({ where: { status: ArticleStatus.PUBLISHED } }),
      prisma.article.count({ where: { status: ArticleStatus.DRAFT } }),
      prisma.article.count({ where: { status: ArticleStatus.IN_REVIEW } }),
      prisma.article.count({ where: { status: ArticleStatus.SCHEDULED } }),
      prisma.category.count({ where: { isActive: true } }),
      prisma.breakingNewsItem.count({ where: { isActive: true } }),
      prisma.adPlacement.count({ where: { isActive: true, destinationStatus: "VALID" } }),
      prisma.adPlacement.count({ where: { destinationStatus: "PLACEHOLDER_FLAGGED" } }),
      prisma.video.count({ where: { isActive: true } }),
      prisma.mediaAsset.count(),
      Promise.all([
        prisma.contactSubmission.count({ where: { status: "NEW" } }),
        prisma.membershipApplication.count({ where: { status: "PENDING" } }),
        prisma.careerApplication.count({ where: { status: "RECEIVED" } }),
      ]),
      prisma.article.findMany({
        select: {
          id: true,
          slug: true,
          headline: true,
          status: true,
          updatedAt: true,
          category: { select: { name: true } },
          author: { select: { name: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 6,
      }),
      prisma.auditLog.findMany({
        include: { actorUser: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalArticles,
        publishedArticles,
        draftArticles,
        inReviewArticles,
        scheduledArticles,
        totalCategories,
        activeBreaking,
        activeAds,
        flaggedAds,
        videosCount,
        mediaCount,
        pendingContacts: pendingSubmissions[0],
        pendingMemberships: pendingSubmissions[1],
        pendingCareers: pendingSubmissions[2],
      },
      recentArticles,
      recentAuditLogs,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
