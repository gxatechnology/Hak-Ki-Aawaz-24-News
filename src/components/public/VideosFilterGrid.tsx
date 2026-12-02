"use client";

import React, { useState } from "react";
import { Play, PlayCircle, X, ExternalLink } from "lucide-react";

interface VideoCardItem {
  id: string;
  youtubeVideoId: string;
  title: string;
  watchUrl: string;
  embedUrl?: string;
  thumbnailUrl: string;
  duration: string | null;
  formatType: string;
  isOfficialChannelVideo: boolean;
}

export function VideosFilterGrid({ videos }: { videos: VideoCardItem[] }) {
  const [filter, setFilter] = useState<"ALL" | "VIDEO_REPORT" | "SHORT">("ALL");
  const [playingVideo, setPlayingVideo] = useState<VideoCardItem | null>(null);

  const reports = videos.filter((v) => v.formatType === "VIDEO_REPORT");
  const shorts = videos.filter((v) => v.formatType === "SHORT");
  const filtered = filter === "ALL" ? videos : filter === "VIDEO_REPORT" ? reports : shorts;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "ALL" as const, label: `सभी वीडियो (${videos.length})` },
            { key: "VIDEO_REPORT" as const, label: `वीडियो रिपोर्ट (${reports.length})` },
            { key: "SHORT" as const, label: `शॉर्ट्स (${shorts.length})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-md px-4 py-2 text-xs font-bold transition ${
                filter === tab.key
                  ? "bg-[var(--accent-crimson)] text-white"
                  : "border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-crimson)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Click-to-Play Theater Box */}
      {playingVideo && (
        <div className="rounded-lg border-2 border-[var(--accent-crimson)] bg-[var(--brand-navy)] p-4 text-white">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold sm:text-base">{playingVideo.title}</h2>
            <div className="flex items-center gap-3">
              <a
                href={playingVideo.watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-300 hover:underline"
              >
                YouTube <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setPlayingVideo(null)}
                aria-label="Close video player"
                className="rounded bg-white/10 p-1 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="aspect-video w-full overflow-hidden rounded bg-black">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${playingVideo.youtubeVideoId}?autoplay=1`}
              title={playingVideo.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        </div>
      )}

      {/* Portrait Shorts Shelf when viewing SHORTS or dedicated strip in ALL */}
      {filter === "SHORT" ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {filtered.map((v) => (
            <article
              key={v.id}
              id={`v-${v.youtubeVideoId}`}
              className="group flex flex-col overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <button
                type="button"
                onClick={() => setPlayingVideo(v)}
                aria-label={`Play Short: ${v.title}`}
                className="relative aspect-[9/16] w-full overflow-hidden bg-slate-900 text-left"
              >
                <img
                  src={v.thumbnailUrl}
                  onError={(e) => {
                    e.currentTarget.src = `https://i.ytimg.com/vi/${v.youtubeVideoId}/hqdefault.jpg`;
                  }}
                  alt={v.title}
                  width={360}
                  height={640}
                  loading="eager"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <span className="absolute left-2 top-2 rounded bg-[var(--accent-crimson)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  SHORTS
                </span>
                <span className="absolute inset-0 flex items-center justify-center bg-black/25 transition group-hover:bg-black/40">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-crimson)] text-white shadow-lg">
                    <Play className="h-5 w-5 fill-current pl-0.5" />
                  </span>
                </span>
                {v.duration && (
                  <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                    {v.duration}
                  </span>
                )}
              </button>
              <div className="flex flex-1 flex-col justify-between p-2.5">
                <h3 className="line-clamp-2 text-xs font-bold text-[var(--text-primary)]">{v.title}</h3>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => (
            <article
              key={v.id}
              id={`v-${v.youtubeVideoId}`}
              className="group flex flex-col overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <button
                type="button"
                onClick={() => setPlayingVideo(v)}
                aria-label={`Play Video: ${v.title}`}
                className="relative aspect-video w-full overflow-hidden bg-slate-900 text-left"
              >
                <img
                  src={v.thumbnailUrl}
                  onError={(e) => {
                    e.currentTarget.src = `https://i.ytimg.com/vi/${v.youtubeVideoId}/hqdefault.jpg`;
                  }}
                  alt={v.title}
                  width={480}
                  height={360}
                  loading="eager"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute left-2.5 top-2.5 rounded bg-[var(--accent-crimson)] px-2 py-0.5 text-[10px] font-bold text-white">
                  {v.formatType === "SHORT" ? "SHORTS" : "वीडियो रिपोर्ट"}
                </span>
                <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover:bg-black/35">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-crimson)] text-white shadow-lg transition group-hover:scale-110">
                    <Play className="h-5 w-5 fill-current pl-0.5" />
                  </span>
                </span>
                {v.duration && (
                  <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-xs font-semibold text-white">
                    {v.duration}
                  </span>
                )}
              </button>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="flex-1 text-sm font-bold text-[var(--text-primary)] sm:text-base">{v.title}</h2>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPlayingVideo(v)}
                    className="inline-flex items-center gap-1 font-bold text-[var(--accent-crimson)] hover:underline"
                  >
                    <PlayCircle className="h-4 w-4" />
                    यहीं चलाएं · Watch Here
                  </button>
                  <a
                    href={v.watchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--accent-crimson)] hover:underline"
                  >
                    YouTube <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
