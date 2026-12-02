import { NextRequest, NextResponse } from "next/server";
import { RegionType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { categorySchema } from "@/lib/validation/schemas";
import { writeAuditLog } from "@/lib/security/audit";
import { safeRevalidatePublic } from "@/lib/services/articles";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth(PERMISSIONS.ARTICLES_READ);
    const [categories, regions, tags, authors, reporters] = await Promise.all([
      prisma.category.findMany({
        include: { parent: { select: { id: true, name: true } }, _count: { select: { primaryArticles: true } } },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.region.findMany({
        include: { parent: { select: { id: true, name: true } }, _count: { select: { articles: true } } },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.tag.findMany({
        include: { _count: { select: { articles: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.author.findMany({
        include: { _count: { select: { articles: true } } },
        orderBy: { name: "asc" },
      }),
      prisma.reporter.findMany({
        include: { region: { select: { id: true, name: true } }, _count: { select: { articles: true } } },
        orderBy: { name: "asc" },
      }),
    ]);

    return NextResponse.json({ categories, regions, tags, authors, reporters });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const entity = body?.entity;

    if (entity === "category") {
      const user = await requireAuth(PERMISSIONS.TAXONOMY_MANAGE);
      const parsed = categorySchema.parse(body);
      const category = await prisma.category.create({ data: parsed });
      await writeAuditLog({ actorUserId: user.id, action: "category.create", entityType: "Category", entityId: category.id });
      safeRevalidatePublic();
      return NextResponse.json({ category }, { status: 201 });
    }

    if (entity === "region") {
      const user = await requireAuth(PERMISSIONS.TAXONOMY_MANAGE);
      const parsed = z
        .object({
          slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
          name: z.string().min(1).max(120),
          hindiName: z.string().max(120).optional().nullable(),
          type: z.nativeEnum(RegionType).default(RegionType.CITY),
          parentId: z.string().optional().nullable(),
        })
        .parse(body);
      const region = await prisma.region.create({ data: parsed });
      await writeAuditLog({ actorUserId: user.id, action: "region.create", entityType: "Region", entityId: region.id });
      safeRevalidatePublic();
      return NextResponse.json({ region }, { status: 201 });
    }

    if (entity === "tag") {
      const user = await requireAuth(PERMISSIONS.TAXONOMY_MANAGE);
      const parsed = z
        .object({
          slug: z.string().min(2).max(100).regex(/^[a-z0-9-]+$/),
          name: z.string().min(1).max(100),
          hindiName: z.string().max(100).optional().nullable(),
        })
        .parse(body);
      const tag = await prisma.tag.create({ data: parsed });
      await writeAuditLog({ actorUserId: user.id, action: "tag.create", entityType: "Tag", entityId: tag.id });
      return NextResponse.json({ tag }, { status: 201 });
    }

    if (entity === "author" || entity === "reporter") {
      const user = await requireAuth(PERMISSIONS.AUTHORS_MANAGE);
      const parsed = z
        .object({
          slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
          name: z.string().min(2).max(120),
          hindiName: z.string().max(120).optional().nullable(),
          designation: z.string().max(120).optional().nullable(),
          beat: z.string().max(120).optional().nullable(),
          bio: z.string().max(600).optional().nullable(),
          email: z.string().email().optional().or(z.literal("")),
        })
        .parse(body);

      if (entity === "author") {
        const author = await prisma.author.create({
          data: {
            slug: parsed.slug,
            name: parsed.name.trim(),
            hindiName: parsed.hindiName?.trim() || null,
            designation: parsed.designation?.trim() || "Staff Correspondent",
            bio: parsed.bio?.trim() || null,
            email: parsed.email || null,
          },
        });
        await writeAuditLog({ actorUserId: user.id, action: "author.create", entityType: "Author", entityId: author.id });
        return NextResponse.json({ author }, { status: 201 });
      }
      const reporter = await prisma.reporter.create({
        data: {
          slug: parsed.slug,
          name: parsed.name.trim(),
          hindiName: parsed.hindiName?.trim() || null,
          beat: parsed.beat?.trim() || null,
          email: parsed.email || null,
        },
      });
      await writeAuditLog({ actorUserId: user.id, action: "reporter.create", entityType: "Reporter", entityId: reporter.id });
      return NextResponse.json({ reporter }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported taxonomy entity" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.TAXONOMY_MANAGE);
    const { searchParams } = new URL(req.url);
    const entity = searchParams.get("entity");
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    if (entity === "tag") {
      await prisma.tag.delete({ where: { id } });
      await writeAuditLog({ actorUserId: user.id, action: "tag.delete", entityType: "Tag", entityId: id });
      return NextResponse.json({ ok: true });
    }
    if (entity === "category") {
      const count = await prisma.article.count({ where: { categoryId: id } });
      if (count > 0) {
        return NextResponse.json({ error: "Cannot delete a category with assigned articles" }, { status: 400 });
      }
      await prisma.category.delete({ where: { id } });
      await writeAuditLog({ actorUserId: user.id, action: "category.delete", entityType: "Category", entityId: id });
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: "Unsupported delete entity" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}
