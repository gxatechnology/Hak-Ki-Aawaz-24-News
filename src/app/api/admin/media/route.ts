import { NextRequest, NextResponse } from "next/server";
import { MediaRole } from "@prisma/client";
import path from "node:path";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import {
  ALLOWED_MEDIA_MIMES,
  getStorageDriver,
  validateUploadBuffer,
} from "@/lib/storage";
import { extractImageDimensions } from "@/lib/media/dimensions";
import { writeAuditLog } from "@/lib/security/audit";
import { z } from "zod";

export async function GET(req: NextRequest) {
  try {
    await requireAuth(PERMISSIONS.MEDIA_UPLOAD);
    const { searchParams } = new URL(req.url);
    const role = searchParams.get("role") as MediaRole | null;
    const mimeFilter = searchParams.get("mime")?.trim() || "";
    const q = searchParams.get("q")?.trim() || "";
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const limit = Math.min(60, Math.max(1, Number(searchParams.get("limit") || "24")));

    const where = {
      ...(role && Object.values(MediaRole).includes(role) ? { role } : {}),
      ...(mimeFilter === "image"
        ? { mimeType: { startsWith: "image/" } }
        : mimeFilter === "video"
        ? { mimeType: { startsWith: "video/" } }
        : mimeFilter === "pdf"
        ? { mimeType: "application/pdf" }
        : {}),
      ...(q
        ? {
            OR: [
              { fileName: { contains: q, mode: "insensitive" as const } },
              { altText: { contains: q, mode: "insensitive" as const } },
              { caption: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [items, total, shaCountsRaw] = await Promise.all([
      prisma.mediaAsset.findMany({
        where,
        include: {
          _count: {
            select: {
              featuredIn: true,
              galleryIn: true,
              adPlacements: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.mediaAsset.count({ where }),
      prisma.mediaAsset.groupBy({
        by: ["sha256"],
        where: { sha256: { not: null } },
        _count: { sha256: true },
        having: { sha256: { _count: { gt: 1 } } },
      }),
    ]);

    const duplicateHashes = new Set(
      shaCountsRaw.map((r) => r.sha256).filter((x): x is string => Boolean(x))
    );

    return NextResponse.json({
      items: items.map((item) => ({
        ...item,
        usageCount:
          item._count.featuredIn + item._count.galleryIn + item._count.adPlacements,
        isDuplicate: Boolean(item.sha256 && duplicateHashes.has(item.sha256)),
      })),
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
    const user = await requireAuth(PERMISSIONS.MEDIA_UPLOAD);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file upload" }, { status: 400 });
    }

    const mimeType = file.type;
    const ext = ALLOWED_MEDIA_MIMES.get(mimeType);
    if (!ext) {
      return NextResponse.json(
        { error: `Unsupported file type: ${mimeType}` },
        { status: 400 }
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const check = validateUploadBuffer(buffer, mimeType);
    if (!check.valid) {
      return NextResponse.json({ error: check.reason }, { status: 400 });
    }

    const safeBase = path
      .basename(file.name, path.extname(file.name))
      .replace(/[^a-zA-Z0-9_-]/g, "-")
      .slice(0, 60) || "upload";
    const key = `uploads/${Date.now()}-${crypto.randomUUID().slice(0, 8)}-${safeBase}${ext}`;

    const storage = getStorageDriver();
    const stored = await storage.put(key, buffer, mimeType);

    const roleRaw = String(form.get("role") || "GENERAL");
    const role = Object.values(MediaRole).includes(roleRaw as MediaRole)
      ? (roleRaw as MediaRole)
      : MediaRole.GENERAL;

    const dims = extractImageDimensions(buffer, mimeType);
    const asset = await prisma.mediaAsset.create({
      data: {
        storageKey: stored.storageKey,
        publicUrl: stored.publicUrl,
        fileName: `${safeBase}${ext}`,
        mimeType,
        bytes: buffer.length,
        sha256: stored.sha256,
        width: dims.width,
        height: dims.height,
        altText: String(form.get("altText") || "").trim() || null,
        caption: String(form.get("caption") || "").trim() || null,
        credit: String(form.get("credit") || "").trim() || null,
        role,
        uploadedById: user.id,
      },
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: "media.upload",
      entityType: "MediaAsset",
      entityId: asset.id,
      details: { fileName: asset.fileName, bytes: asset.bytes, mimeType: asset.mimeType },
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.MEDIA_MANAGE);
    const body = await req.json();
    const parsed = z
      .object({
        id: z.string().min(1),
        fileName: z.string().min(1).max(180).optional(),
        altText: z.string().max(300).optional().nullable(),
        caption: z.string().max(400).optional().nullable(),
        credit: z.string().max(200).optional().nullable(),
        role: z.nativeEnum(MediaRole).optional(),
      })
      .parse(body);

    const updated = await prisma.mediaAsset.update({
      where: { id: parsed.id },
      data: {
        ...(parsed.fileName ? { fileName: parsed.fileName.trim() } : {}),
        ...(parsed.altText !== undefined ? { altText: parsed.altText?.trim() || null } : {}),
        ...(parsed.caption !== undefined ? { caption: parsed.caption?.trim() || null } : {}),
        ...(parsed.credit !== undefined ? { credit: parsed.credit?.trim() || null } : {}),
        ...(parsed.role ? { role: parsed.role } : {}),
      },
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: "media.update",
      entityType: "MediaAsset",
      entityId: updated.id,
      details: { fileName: updated.fileName, role: updated.role },
    });
    return NextResponse.json({ asset: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.MEDIA_MANAGE);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const force = searchParams.get("force") === "true";
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

    const asset = await prisma.mediaAsset.findUnique({
      where: { id },
      include: {
        _count: {
          select: { featuredIn: true, galleryIn: true, adPlacements: true },
        },
      },
    });
    if (!asset) return NextResponse.json({ error: "Media not found" }, { status: 404 });

    const refs =
      asset._count.featuredIn + asset._count.galleryIn + asset._count.adPlacements;
    if (refs > 0 && !force) {
      return NextResponse.json(
        {
          error: `Media asset is referenced by ${refs} article(s)/ad(s). Unlink or pass force=true after confirmation.`,
          usageCount: refs,
        },
        { status: 409 }
      );
    }

    const storage = getStorageDriver();
    await storage.remove(asset.storageKey);
    await prisma.mediaAsset.delete({ where: { id } });

    await writeAuditLog({
      actorUserId: user.id,
      action: "media.delete",
      entityType: "MediaAsset",
      entityId: id,
      details: { storageKey: asset.storageKey, forced: force, priorRefs: refs },
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
