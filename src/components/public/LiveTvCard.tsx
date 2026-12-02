"use client";

import React, { useState } from "react";
import { Play, Radio, ExternalLink, Info } from "lucide-react";

interface LiveTvCardProps {
  title: string;
  channelName: string;
  embedUrl: string;
  watchUrl?: string | null;
  youtubeVideoId?: string | null;
  isThirdParty: boolean;
  isLiveConfirmed?: boolean;
}

export function LiveTvCard({
  title,
  channelName,
  embedUrl,
  watchUrl,
  youtubeVideoId,
  isThirdParty,
  isLiveConfirmed = false,
}: LiveTvCardProps) {
  const [playing, setPlaying] = useState(false);
  const posterUrl = youtubeVideoId
    ? `https://i.ytimg.com/vi/${youtubeVideoId}/hqdefault.jpg`
    : null;

  return (
    <div className="overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--brand-navy)]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs text-white">
        <span className="inline-flex items-center gap-1.5 font-bold">
          <Radio className={`h-3.5 w-3.5 ${isLiveConfirmed ? "text-red-400 animate-pulse" : "text-amber-300"}`} aria-hidden="true" />
          <span>{isLiveConfirmed ? `LIVE · ${title}` : title}</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-slate-200">
          <Info className="h-3 w-3" aria-hidden="true" />
          {isThirdParty
            ? `तृतीय पक्ष प्रसारण · ${channelName} (Third-Party)`
            : channelName}
        </span>
      </div>

      <div className="relative aspect-video w-full bg-neutral-950">
        {playing ? (
          <iframe
            src={embedUrl.includes("autoplay=0") ? embedUrl.replace("autoplay=0", "autoplay=1") : embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <div className="relative flex h-full w-full items-center justify-center">
            {posterUrl && (
              <img
                src={posterUrl}
                alt={title}
                width={480}
                height={360}
                loading="eager"
                className="h-full w-full object-cover opacity-80"
              />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-black/45 p-4 text-center">
              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-crimson)] px-5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-[var(--accent-crimson-hover)]"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>{isLiveConfirmed ? "लाइव प्रसारण देखें · Watch Live" : "प्रसारण चलाएं · Play Broadcast"}</span>
              </button>
              {watchUrl && (
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-200 hover:underline"
                >
                  <span>YouTube पर खोलें</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {isThirdParty && (
        <div className="border-t border-white/10 bg-black/25 px-3 py-1.5 text-[11px] text-slate-300">
          अस्वीकरण: यह प्रसारण तृतीय पक्ष ({channelName}) द्वारा होस्ट किया गया है; हक की आवाज़ 24 न्यूज़ इस फीड का स्वामित्व नहीं रखता।
        </div>
      )}
    </div>
  );
}
