import { prisma } from "@/lib/prisma";
import { VideoFormatType } from "@prisma/client";

export interface YouTubeSyncResult {
  mode: "api" | "fallback";
  syncedCount: number;
  skippedCount: number;
  message: string;
}

export async function syncOfficialYouTubeChannel(): Promise<YouTubeSyncResult> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const ytProfile = await prisma.socialProfile.findUnique({
    where: { platform: "youtube" },
  });
  const channelId =
    ytProfile?.channelId?.trim() ||
    process.env.YOUTUBE_CHANNEL_ID?.trim() ||
    "UCEgs_hR5x1HDKFQwrHwQCEw";

  if (!apiKey) {
    const existingCount = await prisma.video.count({
      where: { isOfficialChannelVideo: true, isActive: true },
    });
    return {
      mode: "fallback",
      syncedCount: 0,
      skippedCount: existingCount,
      message:
        "YOUTUBE_API_KEY is not configured; using verified database video catalog as graceful fallback.",
    };
  }

  try {
    const searchUrl = new URL("https://www.googleapis.com/youtube/v3/search");
    searchUrl.searchParams.set("part", "snippet");
    searchUrl.searchParams.set("channelId", channelId);
    searchUrl.searchParams.set("maxResults", "15");
    searchUrl.searchParams.set("order", "date");
    searchUrl.searchParams.set("type", "video");
    searchUrl.searchParams.set("key", apiKey);

    const res = await fetch(searchUrl.toString(), {
      next: { revalidate: 300 },
    });

    if (!res.ok) {
      return {
        mode: "fallback",
        syncedCount: 0,
        skippedCount: 0,
        message: `YouTube API returned HTTP ${res.status}; serving cached CMS video catalog.`,
      };
    }

    const payload = (await res.json()) as {
      items?: Array<{
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          description?: string;
          publishedAt?: string;
          thumbnails?: { high?: { url?: string }; default?: { url?: string } };
        };
      }>;
    };

    let syncedCount = 0;
    let skippedCount = 0;

    for (const item of payload.items ?? []) {
      const videoId = item.id?.videoId;
      if (!videoId) {
        skippedCount++;
        continue;
      }
      const title = item.snippet?.title?.trim() || `Video ${videoId}`;
      const thumb =
        item.snippet?.thumbnails?.high?.url ||
        item.snippet?.thumbnails?.default?.url ||
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

      await prisma.video.upsert({
        where: { youtubeVideoId: videoId },
        update: {
          title,
          description: item.snippet?.description ?? null,
          thumbnailUrl: thumb,
          publishedAt: item.snippet?.publishedAt
            ? new Date(item.snippet.publishedAt)
            : undefined,
          isOfficialChannelVideo: true,
        },
        create: {
          youtubeVideoId: videoId,
          title,
          description: item.snippet?.description ?? null,
          watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
          thumbnailUrl: thumb,
          formatType: VideoFormatType.VIDEO_REPORT,
          isOfficialChannelVideo: true,
          isActive: true,
          publishedAt: item.snippet?.publishedAt
            ? new Date(item.snippet.publishedAt)
            : new Date(),
        },
      });
      syncedCount++;
    }

    return {
      mode: "api",
      syncedCount,
      skippedCount,
      message: `Synchronized ${syncedCount} videos from official channel ${channelId}.`,
    };
  } catch (err) {
    return {
      mode: "fallback",
      syncedCount: 0,
      skippedCount: 0,
      message: `YouTube API error (${err instanceof Error ? err.message : "unknown"}); falling back to stored catalog.`,
    };
  }
}
