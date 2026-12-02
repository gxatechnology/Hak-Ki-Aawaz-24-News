import React from "react";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";
import { VideosFilterGrid } from "@/components/public/VideosFilterGrid";
import { ExternalLink } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function VideosPage() {
  const [videos, ytProfile] = await Promise.all([
    prisma.video.findMany({
      where: { isActive: true },
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
    }),
    prisma.socialProfile.findUnique({ where: { platform: "youtube" } }),
  ]);

  return (
    <PublicShell>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b-2 border-[var(--accent-crimson)] pb-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">वीडियो समाचार · Video News</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            आधिकारिक चैनल: {ytProfile?.handle || "@hakkiaawaz24news"}
          </p>
        </div>
        {ytProfile && (
          <a
            href={`${ytProfile.url}${ytProfile.url.includes("?") ? "&" : "?"}sub_confirmation=1`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-crimson)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-crimson-hover)]"
          >
            <span>YouTube सब्सक्राइब करें · Subscribe</span>
            <ExternalLink className="h-4 w-4" />
          </a>
        )}
      </header>

      <VideosFilterGrid videos={videos} />
    </PublicShell>
  );
}
