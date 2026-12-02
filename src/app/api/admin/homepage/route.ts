import { NextRequest, NextResponse } from "next/server";
import { LayoutVersionStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS, hasPermission } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { homepageBuilderPayloadSchema } from "@/lib/validation/schemas";
import { writeAuditLog } from "@/lib/security/audit";
import { safeRevalidatePublic } from "@/lib/services/articles";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth(PERMISSIONS.HOMEPAGE_EDIT);
    const [versions, categories, regions, recentArticles] = await Promise.all([
      prisma.homepageLayoutVersion.findMany({
        orderBy: { versionNo: "desc" },
        take: 15,
        include: { sections: { orderBy: { sortOrder: "asc" } } },
      }),
      prisma.category.findMany({
        where: { isActive: true },
        select: {
          slug: true,
          name: true,
          hindiName: true,
          _count: { select: { primaryArticles: true } },
        },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.region.findMany({
        where: { isActive: true },
        select: { slug: true, name: true, hindiName: true, type: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.article.findMany({
        where: { status: "PUBLISHED" },
        select: {
          slug: true,
          headline: true,
          publishedAt: true,
          category: { select: { name: true, slug: true } },
          featuredImage: { select: { publicUrl: true } },
        },
        orderBy: { publishedAt: "desc" },
        take: 60,
      }),
    ]);

    return NextResponse.json({ versions, categories, regions, recentArticles });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.HOMEPAGE_EDIT);
    const body = await req.json();

    if (body?.action === "restore") {
      const canPublish = hasPermission(user.roleCode, PERMISSIONS.HOMEPAGE_PUBLISH, user.permissions);
      if (!canPublish) {
        return NextResponse.json({ error: "Publishing permission required to restore layout" }, { status: 403 });
      }
      const versionId = z.string().min(1).parse(body.versionId);
      const target = await prisma.homepageLayoutVersion.findUnique({
        where: { id: versionId },
        include: { sections: { orderBy: { sortOrder: "asc" } } },
      });
      if (!target) {
        return NextResponse.json({ error: "Layout version not found" }, { status: 404 });
      }

      const maxVer = await prisma.homepageLayoutVersion.aggregate({ _max: { versionNo: true } });
      const nextVer = (maxVer._max.versionNo ?? 0) + 1;

      await prisma.homepageLayoutVersion.updateMany({
        where: { status: LayoutVersionStatus.PUBLISHED },
        data: { status: LayoutVersionStatus.ARCHIVED },
      });

      const restored = await prisma.homepageLayoutVersion.create({
        data: {
          versionNo: nextVer,
          label: `Restored from v${target.versionNo}: ${target.label}`,
          status: LayoutVersionStatus.PUBLISHED,
          publishedAt: new Date(),
          configJson: target.configJson ?? [],
          sections: {
            create: target.sections.map((s) => ({
              sectionKey: s.sectionKey,
              title: s.title,
              hindiTitle: s.hindiTitle,
              layoutVariant: s.layoutVariant,
              isEnabled: s.isEnabled,
              sortOrder: s.sortOrder,
              storyCount: s.storyCount,
              categorySlug: s.categorySlug,
              regionSlug: s.regionSlug,
              pinnedSlugs: s.pinnedSlugs ?? [],
              selectedSlugs: s.selectedSlugs ?? [],
              adSlotKey: s.adSlotKey,
            })),
          },
        },
        include: { sections: { orderBy: { sortOrder: "asc" } } },
      });

      await writeAuditLog({
        actorUserId: user.id,
        action: "homepage.restore",
        entityType: "HomepageLayoutVersion",
        entityId: restored.id,
        details: { restoredFromVersion: target.versionNo, newVersion: nextVer },
      });
      safeRevalidatePublic();
      return NextResponse.json({ version: restored });
    }

    const parsed = homepageBuilderPayloadSchema.parse(body);
    if (parsed.action === "publish") {
      const canPublish = hasPermission(user.roleCode, PERMISSIONS.HOMEPAGE_PUBLISH, user.permissions);
      if (!canPublish) {
        return NextResponse.json({ error: "Publishing permission required" }, { status: 403 });
      }
      await prisma.homepageLayoutVersion.updateMany({
        where: { status: LayoutVersionStatus.PUBLISHED },
        data: { status: LayoutVersionStatus.ARCHIVED },
      });
    }

    const maxVer = await prisma.homepageLayoutVersion.aggregate({ _max: { versionNo: true } });
    const nextVer = (maxVer._max.versionNo ?? 0) + 1;
    const normalizedSections = parsed.sections.map((s, idx) => ({
      ...s,
      sortOrder: idx,
    }));

    const created = await prisma.homepageLayoutVersion.create({
      data: {
        versionNo: nextVer,
        label: parsed.label,
        status:
          parsed.action === "publish"
            ? LayoutVersionStatus.PUBLISHED
            : LayoutVersionStatus.DRAFT,
        publishedAt: parsed.action === "publish" ? new Date() : null,
        configJson: normalizedSections,
        sections: {
          create: normalizedSections.map((s) => ({
            sectionKey: s.sectionKey,
            title: s.title,
            hindiTitle: s.hindiTitle ?? null,
            layoutVariant: s.layoutVariant,
            isEnabled: s.isEnabled,
            sortOrder: s.sortOrder,
            storyCount: s.storyCount,
            categorySlug: s.categorySlug ?? null,
            regionSlug: s.regionSlug ?? null,
            pinnedSlugs: s.pinnedSlugs,
            selectedSlugs: s.selectedSlugs,
            adSlotKey: s.adSlotKey ?? null,
          })),
        },
      },
      include: { sections: { orderBy: { sortOrder: "asc" } } },
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: parsed.action === "publish" ? "homepage.publish" : "homepage.draft",
      entityType: "HomepageLayoutVersion",
      entityId: created.id,
      details: { versionNo: nextVer, sectionsCount: normalizedSections.length },
    });

    if (parsed.action === "publish") {
      safeRevalidatePublic();
    }
    return NextResponse.json({ version: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
