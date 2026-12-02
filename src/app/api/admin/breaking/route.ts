import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { breakingNewsSchema } from "@/lib/validation/schemas";
import { writeAuditLog } from "@/lib/security/audit";
import { safeRevalidatePublic } from "@/lib/services/articles";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth(PERMISSIONS.BREAKING_MANAGE);
    const [items, configRow] = await Promise.all([
      prisma.breakingNewsItem.findMany({
        include: { article: { select: { id: true, slug: true, headline: true } } },
        orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
      }),
      prisma.websiteSetting.findUnique({ where: { key: "breaking_ticker_config" } }),
    ]);
    return NextResponse.json({
      items,
      tickerConfig: configRow?.valueJson ?? {
        enabled: true,
        speedSeconds: 32,
        pauseOnHover: true,
        labelHindi: "ब्रेकिंग न्यूज़",
        labelEnglish: "BREAKING",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.BREAKING_MANAGE);
    const body = await req.json();

    if (body?.type === "ticker_config") {
      const cfg = z
        .object({
          enabled: z.boolean(),
          speedSeconds: z.number().int().min(10).max(120),
          pauseOnHover: z.boolean(),
          labelHindi: z.string().min(1).max(40),
          labelEnglish: z.string().min(1).max(40),
        })
        .parse(body.config);

      await prisma.websiteSetting.upsert({
        where: { key: "breaking_ticker_config" },
        update: { valueJson: cfg },
        create: { key: "breaking_ticker_config", valueJson: cfg },
      });
      await writeAuditLog({
        actorUserId: user.id,
        action: "breaking.config_update",
        entityType: "WebsiteSetting",
        entityId: "breaking_ticker_config",
        details: cfg,
      });
      safeRevalidatePublic();
      return NextResponse.json({ tickerConfig: cfg });
    }

    const parsed = breakingNewsSchema.parse(body);
    const item = await prisma.breakingNewsItem.create({
      data: {
        headline: parsed.headline.trim(),
        articleId: parsed.articleId || null,
        customUrl: parsed.customUrl?.trim() || null,
        priority: parsed.priority,
        isActive: parsed.isActive,
        startsAt: parsed.startsAt ? new Date(parsed.startsAt) : null,
        expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
      },
    });
    await writeAuditLog({
      actorUserId: user.id,
      action: "breaking.create",
      entityType: "BreakingNewsItem",
      entityId: item.id,
      details: { headline: item.headline },
    });
    safeRevalidatePublic();
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.BREAKING_MANAGE);
    const body = await req.json();
    const id = z.string().min(1).parse(body?.id);
    const parsed = breakingNewsSchema.partial().parse(body);

    const updated = await prisma.breakingNewsItem.update({
      where: { id },
      data: {
        ...(parsed.headline !== undefined ? { headline: parsed.headline.trim() } : {}),
        ...(parsed.articleId !== undefined ? { articleId: parsed.articleId || null } : {}),
        ...(parsed.customUrl !== undefined ? { customUrl: parsed.customUrl?.trim() || null } : {}),
        ...(parsed.priority !== undefined ? { priority: parsed.priority } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.startsAt !== undefined
          ? { startsAt: parsed.startsAt ? new Date(parsed.startsAt) : null }
          : {}),
        ...(parsed.expiresAt !== undefined
          ? { expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null }
          : {}),
      },
    });
    await writeAuditLog({
      actorUserId: user.id,
      action: "breaking.update",
      entityType: "BreakingNewsItem",
      entityId: id,
      details: { isActive: updated.isActive, priority: updated.priority },
    });
    safeRevalidatePublic();
    return NextResponse.json({ item: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.BREAKING_MANAGE);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await prisma.breakingNewsItem.delete({ where: { id } });
    await writeAuditLog({
      actorUserId: user.id,
      action: "breaking.delete",
      entityType: "BreakingNewsItem",
      entityId: id,
    });
    safeRevalidatePublic();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
