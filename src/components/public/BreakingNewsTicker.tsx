"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Pause, Play, Zap } from "lucide-react";

export interface TickerItem {
  id: string;
  headline: string;
  customUrl?: string | null;
  article?: { slug: string; headline: string } | null;
}

interface BreakingNewsTickerProps {
  items: TickerItem[];
  config: {
    enabled: boolean;
    speedSeconds: number;
    pauseOnHover: boolean;
    labelHindi: string;
    labelEnglish: string;
  };
}

export function BreakingNewsTicker({ items, config }: BreakingNewsTickerProps) {
  const [paused, setPaused] = useState(false);

  if (!config.enabled || items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Breaking news ticker"
      className={`border-b border-[var(--border-hairline)] bg-[var(--ticker-bg)] text-[var(--ticker-text)] ${
        paused ? "hka-ticker-paused" : ""
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2">
        <Link
          href="/breaking"
          className="inline-flex shrink-0 items-center gap-1.5 rounded bg-[var(--accent-crimson)] px-2.5 py-1 text-xs font-bold tracking-wide text-white"
        >
          <Zap className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{config.labelHindi || "ब्रेकिंग"}</span>
        </Link>

        <div
          className="hka-ticker-container relative min-w-0 flex-1 overflow-hidden"
          style={
            {
              "--ticker-duration": `${Math.max(12, Math.min(120, config.speedSeconds || 32))}s`,
            } as React.CSSProperties
          }
        >
          <div className="hka-ticker-track gap-8 text-sm font-medium">
            {[...items, ...items].map((item, idx) => {
              const href = item.article?.slug
                ? `/article/${item.article.slug}`
                : item.customUrl || "/breaking";
              return (
                <Link
                  key={`${item.id}-${idx}`}
                  href={href}
                  className="inline-flex items-center gap-2 text-gray-100 transition hover:text-red-300 focus:underline focus:outline-none"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-red-400" aria-hidden="true" />
                  <span>{item.headline}</span>
                </Link>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Resume breaking news ticker" : "Pause breaking news ticker"}
          aria-pressed={paused}
          className="inline-flex shrink-0 items-center gap-1 rounded border border-white/20 px-2 py-1 text-xs text-gray-200 transition hover:bg-white/10"
        >
          {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          <span className="hidden sm:inline">{paused ? "चलाएं" : "रोकें"}</span>
        </button>
      </div>
    </section>
  );
}
