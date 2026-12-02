"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";

export interface PublicAdItem {
  id: string;
  title: string;
  creativeUrl?: string | null;
  creativeMedia?: { publicUrl: string; width?: number | null; height?: number | null } | null;
  altText?: string | null;
  destinationUrl?: string | null;
  isNonClickable?: boolean;
  desktopSize: string;
  campaign?: { advertiser?: { name: string } };
}

export function AdBannerSlot({
  ads,
  slotLabel = "विज्ञापन · ADVERTISEMENT",
  variant = "horizontal",
}: {
  ads?: PublicAdItem[];
  slotLabel?: string;
  variant?: "horizontal" | "sidebar";
}) {
  const trackedRef = useRef<Set<string>>(new Set());
  const [rotIdx, setRotIdx] = useState(0);
  const validAds = ads && ads.length > 0 ? ads : [];
  const activeAd = validAds.length > 0 ? validAds[rotIdx % validAds.length] : null;

  useEffect(() => {
    if (validAds.length <= 1) return;
    const timer = setInterval(() => {
      setRotIdx((prev) => (prev + 1) % validAds.length);
    }, 12000);
    return () => clearInterval(timer);
  }, [validAds.length]);

  useEffect(() => {
    if (!activeAd || trackedRef.current.has(activeAd.id)) return;
    trackedRef.current.add(activeAd.id);
    fetch("/api/public/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        formType: "ad_track",
        placementId: activeAd.id,
        event: "impression",
      }),
    }).catch(() => {});
  }, [activeAd]);

  const handleClick = () => {
    if (!activeAd) return;
    fetch("/api/public/submissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        formType: "ad_track",
        placementId: activeAd.id,
        event: "click",
      }),
    }).catch(() => {});
  };

  if (!activeAd) {
    return (
      <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs">
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-[var(--text-muted)]">
          {slotLabel}
        </span>
        <span className="font-semibold text-[var(--text-primary)]">
          हक की आवाज़ 24 न्यूज़ पर अपना विज्ञापन दें
        </span>
        <Link href="/advertise" className="font-bold text-[var(--accent-crimson)] hover:underline">
          संपर्क करें →
        </Link>
      </div>
    );
  }

  const imgSrc = activeAd.creativeMedia?.publicUrl || activeAd.creativeUrl;
  const isNonClickable = Boolean(activeAd.isNonClickable || !activeAd.destinationUrl);
  const creativeVisual =
    imgSrc && imgSrc.trim().length > 0 ? (
      <img
        src={imgSrc}
        alt={activeAd.altText || activeAd.title}
        width={activeAd.creativeMedia?.width || (variant === "sidebar" ? 300 : 728)}
        height={activeAd.creativeMedia?.height || (variant === "sidebar" ? 250 : 90)}
        loading="eager"
        decoding="async"
        className={`mx-auto object-contain ${
          variant === "sidebar" ? "max-h-64 w-full" : "max-h-24 w-auto sm:max-h-28"
        }`}
      />
    ) : (
      <div className="bg-[var(--bg-subtle)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)]">
        {activeAd.title}
      </div>
    );

  return (
    <aside
      aria-label="Advertisement"
      className={`overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2 text-center ${
        variant === "horizontal" ? "mx-auto w-fit max-w-full px-3" : "w-full"
      }`}
    >
      <div className="mb-1 flex items-center justify-between gap-4 px-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
        <span>{slotLabel}</span>
        {activeAd.campaign?.advertiser?.name && (
          <span className="truncate">{activeAd.campaign.advertiser.name}</span>
        )}
      </div>
      {isNonClickable ? (
        <div className="overflow-hidden rounded">{creativeVisual}</div>
      ) : (
        <a
          href={activeAd.destinationUrl!}
          target="_blank"
          rel="noopener noreferrer sponsored"
          onClick={handleClick}
          className="block overflow-hidden rounded"
        >
          {creativeVisual}
        </a>
      )}
    </aside>
  );
}
