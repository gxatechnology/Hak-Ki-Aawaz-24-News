import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { liveStreamInputSchema } from "@/lib/validation/schemas";
import { extractYouTubeVideoId } from "@/lib/security/sanitize";
import { writeAuditLog } from "@/lib/security/audit";
import { safeRevalidatePublic } from "@/lib/services/articles";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth(PERMISSIONS.LIVETV_MANAGE);
    const streams = await prisma.liveStream.findMany({ orderBy: { priority: "desc" } });
    return NextResponse.json({ streams });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.LIVETV_MANAGE);
    const parsed = liveStreamInputSchema.parse(await req.json());
    const ytId = extractYouTubeVideoId(parsed.youtubeUrlOrId);
    if (!ytId) {
      return NextResponse.json({ error: "Valid YouTube stream URL or video ID required" }, { status: 400 });
    }
    const stream = await prisma.liveStream.create({
      data: {
        title: parsed.title.trim(),
        channelName: parsed.channelName.trim(),
        youtubeVideoId: ytId,
        embedUrl: `https://www.youtube.com/embed/${ytId}?autoplay=0`,
        watchUrl: `https://www.youtube.com/watch?v=${ytId}`,
        isThirdParty: parsed.isThirdParty,
        isActive: parsed.isActive,
        priority: parsed.priority,
      },
    });
    await writeAuditLog({
      actorUserId: user.id,
      action: "livetv.create",
      entityType: "LiveStream",
      entityId: stream.id,
      details: { title: stream.title, isThirdParty: stream.isThirdParty },
    });
    safeRevalidatePublic();
    return NextResponse.json({ stream }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.LIVETV_MANAGE);
    const body = await req.json();
    const id = z.string().min(1).parse(body?.id);
    const updated = await prisma.liveStream.update({
      where: { id },
      data: {
        ...(body.title ? { title: String(body.title).trim() } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        ...(body.priority !== undefined ? { priority: Number(body.priority) } : {}),
      },
    });
    await writeAuditLog({
      actorUserId: user.id,
      action: "livetv.update",
      entityType: "LiveStream",
      entityId: id,
    });
    safeRevalidatePublic();
    return NextResponse.json({ stream: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.LIVETV_MANAGE);
    const id = new URL(req.url).searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await prisma.liveStream.delete({ where: { id } });
    safeRevalidatePublic();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
