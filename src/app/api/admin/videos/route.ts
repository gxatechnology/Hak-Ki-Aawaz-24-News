import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { videoInputSchema } from "@/lib/validation/schemas";
import { extractYouTubeVideoId } from "@/lib/security/sanitize";
import { syncOfficialYouTubeChannel } from "@/lib/youtube/sync";
import { writeAuditLog } from "@/lib/security/audit";
import { safeRevalidatePublic } from "@/lib/services/articles";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth(PERMISSIONS.VIDEOS_MANAGE);
    const [videos, youtubeProfile] = await Promise.all([
      prisma.video.findMany({ orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }, { createdAt: "desc" }] }),
      prisma.socialProfile.findUnique({ where: { platform: "youtube" } }),
    ]);
    return NextResponse.json({ videos, youtubeProfile });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.VIDEOS_MANAGE);
    const body = await req.json();

    if (body?.action === "sync_youtube") {
      const result = await syncOfficialYouTubeChannel();
      await writeAuditLog({
        actorUserId: user.id,
        action: "videos.youtube_sync",
        entityType: "Video",
        details: result,
      });
      safeRevalidatePublic();
      return NextResponse.json({ sync: result });
    }

    const parsed = videoInputSchema.parse(body);
    const videoId = extractYouTubeVideoId(parsed.youtubeUrlOrId);
    if (!videoId) {
      return NextResponse.json({ error: "Invalid YouTube URL or 11-char video ID" }, { status: 400 });
    }

    const video = await prisma.video.upsert({
      where: { youtubeVideoId: videoId },
      update: {
        title: parsed.title.trim(),
        description: parsed.description?.trim() || null,
        duration: parsed.duration?.trim() || null,
        playlistId: parsed.playlistId?.trim() || null,
        formatType: parsed.formatType,
        isOfficialChannelVideo: parsed.isOfficialChannelVideo,
        isFeatured: parsed.isFeatured,
        isActive: parsed.isActive,
      },
      create: {
        youtubeVideoId: videoId,
        title: parsed.title.trim(),
        description: parsed.description?.trim() || null,
        watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        duration: parsed.duration?.trim() || null,
        playlistId: parsed.playlistId?.trim() || null,
        formatType: parsed.formatType,
        isOfficialChannelVideo: parsed.isOfficialChannelVideo,
        isFeatured: parsed.isFeatured,
        isActive: parsed.isActive,
        publishedAt: new Date(),
      },
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: "videos.upsert",
      entityType: "Video",
      entityId: video.id,
      details: { youtubeVideoId: videoId, title: video.title },
    });
    safeRevalidatePublic();
    return NextResponse.json({ video }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.VIDEOS_MANAGE);
    const body = await req.json();
    const id = z.string().min(1).parse(body?.id);
    const updated = await prisma.video.update({
      where: { id },
      data: {
        ...(body.title ? { title: String(body.title).trim() } : {}),
        ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
        ...(body.isFeatured !== undefined ? { isFeatured: Boolean(body.isFeatured) } : {}),
      },
    });
    await writeAuditLog({
      actorUserId: user.id,
      action: "videos.update",
      entityType: "Video",
      entityId: id,
    });
    safeRevalidatePublic();
    return NextResponse.json({ video: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.VIDEOS_MANAGE);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await prisma.video.delete({ where: { id } });
    await writeAuditLog({
      actorUserId: user.id,
      action: "videos.delete",
      entityType: "Video",
      entityId: id,
    });
    safeRevalidatePublic();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
