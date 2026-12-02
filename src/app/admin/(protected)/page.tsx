import React from "react";
import Link from "next/link";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  Plus,
  FileText,
  Zap,
  Megaphone,
  Image as ImageIcon,
  Video,
  Eye,
  LayoutGrid,
  TrendingUp,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    publishedCount,
    draftCount,
    reviewCount,
    breakingCount,
    activeAdsCount,
    flaggedAdsCount,
    mediaCount,
    videosCount,
    viewsAgg,
    adMetricsAgg,
    recentArticles,
    topArticles,
    recentLogs,
  ] = await Promise.all([
    prisma.article.count({ where: { status: ArticleStatus.PUBLISHED } }),
    prisma.article.count({ where: { status: ArticleStatus.DRAFT } }),
    prisma.article.count({ where: { status: ArticleStatus.IN_REVIEW } }),
    prisma.breakingNewsItem.count({ where: { isActive: true } }),
    prisma.adPlacement.count({ where: { isActive: true, destinationStatus: "VALID" } }),
    prisma.adPlacement.count({ where: { destinationStatus: "PLACEHOLDER_FLAGGED" } }),
    prisma.mediaAsset.count(),
    prisma.video.count({ where: { isActive: true } }),
    prisma.article.aggregate({ _sum: { viewsCount: true } }),
    prisma.adPlacement.aggregate({ _sum: { impressionsCount: true, clicksCount: true } }),
    prisma.article.findMany({
      include: {
        category: { select: { name: true } },
        author: { select: { name: true } },
        featuredImage: { select: { publicUrl: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.article.findMany({
      where: { status: ArticleStatus.PUBLISHED },
      include: { category: { select: { name: true } } },
      orderBy: [{ viewsCount: "desc" }, { publishedAt: "desc" }],
      take: 5,
    }),
    prisma.auditLog.findMany({
      include: { actorUser: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  const totalViews = viewsAgg._sum.viewsCount ?? 0;
  const totalImpressions = adMetricsAgg._sum.impressionsCount ?? 0;
  const totalClicks = adMetricsAgg._sum.clicksCount ?? 0;

  const cards = [
    { label: "Published Articles", value: publishedCount.toLocaleString(), sub: `${draftCount} Drafts · ${reviewCount} Review`, href: "/admin/articles?status=PUBLISHED", icon: FileText },
    { label: "Recorded Article Views", value: totalViews.toLocaleString(), sub: "Live database counter", href: "/admin/articles?sort=views_desc", icon: Eye },
    { label: "Active Breaking Alerts", value: breakingCount, sub: "Ticker live control", href: "/admin/breaking", icon: Zap },
    { label: "Ads (Active / Flagged)", value: `${activeAdsCount} / ${flaggedAdsCount}`, sub: `${totalImpressions} Impr · ${totalClicks} Clicks`, href: "/admin/ads", icon: Megaphone },
    { label: "Media Library Assets", value: mediaCount.toLocaleString(), sub: "SHA-256 verified store", href: "/admin/media", icon: ImageIcon },
    { label: "Active Video Reports", value: videosCount, sub: "Official channel catalog", href: "/admin/videos", icon: Video },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">Editorial &amp; Operations Dashboard</h1>
          <p className="text-xs text-[var(--text-muted)] sm:text-sm">
            Hak Ki Aawaz 24 News · Live PostgreSQL Newsroom Console
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/articles/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-crimson)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-crimson-hover)]"
          >
            <Plus className="h-4 w-4" />
            New Article
          </Link>
          <Link
            href="/admin/homepage"
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--bg-page)] px-4 py-2 text-xs font-bold hover:border-[var(--accent-crimson)]"
          >
            <LayoutGrid className="h-4 w-4" />
            Homepage Builder
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className="group flex items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 transition hover:border-[var(--accent-crimson)]"
            >
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  {c.label}
                </p>
                <p className="mt-1 text-2xl font-extrabold text-[var(--text-primary)]">{c.value}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{c.sub}</p>
              </div>
              <div className="rounded-lg bg-[var(--accent-crimson-soft)] p-2.5 text-[var(--accent-crimson)] transition group-hover:scale-105">
                <Icon className="h-6 w-6" />
              </div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider">Recent Stories</h2>
            <Link href="/admin/articles" className="text-xs font-bold text-[var(--accent-crimson)] hover:underline">
              Manage All →
            </Link>
          </div>
          <div className="space-y-3">
            {recentArticles.map((art) => (
              <Link
                key={art.id}
                href={`/admin/articles/${art.id}`}
                className="flex items-center gap-3 border-b border-[var(--border-hairline)] pb-2.5 last:border-b-0"
              >
                <div className="h-10 w-14 shrink-0 overflow-hidden rounded bg-[var(--bg-subtle)]">
                  {art.featuredImage?.publicUrl ? (
                    <img src={art.featuredImage.publicUrl} alt="" className="h-full w-full object-cover object-top" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-[10px] font-bold text-[var(--text-muted)]">HKA</div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold hover:text-[var(--accent-crimson)]">{art.headline}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {art.category.name} · {art.author.name} · {art.viewsCount} views
                  </p>
                </div>
                <span className="shrink-0 rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-bold">
                  {art.status}
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-4">
          <div className="mb-4 flex items-center gap-2 border-b border-[var(--border-hairline)] pb-2">
            <TrendingUp className="h-4 w-4 text-[var(--accent-crimson)]" />
            <h2 className="text-sm font-extrabold uppercase tracking-wider">Most Read Stories</h2>
          </div>
          <ol className="space-y-2.5 text-xs">
            {topArticles.map((art, i) => (
              <li key={art.id} className="flex items-start justify-between gap-2 border-b border-[var(--border-hairline)] pb-2 last:border-b-0">
                <Link href={`/admin/articles/${art.id}`} className="min-w-0 flex-1 font-semibold hover:text-[var(--accent-crimson)]">
                  <span className="mr-1.5 font-mono font-bold text-[var(--accent-crimson)]">0{i + 1}.</span>
                  <span className="line-clamp-2">{art.headline}</span>
                </Link>
                <span className="shrink-0 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[11px] font-bold">
                  {art.viewsCount}
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
            <h2 className="text-sm font-extrabold uppercase tracking-wider">Audit Feed</h2>
            <Link href="/admin/settings" className="text-xs font-bold text-[var(--accent-crimson)] hover:underline">
              All →
            </Link>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No audit events recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {recentLogs.map((log) => (
                <li key={log.id} className="border-b border-[var(--border-hairline)] pb-2 last:border-b-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[var(--accent-crimson)]">{log.action}</span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {new Date(log.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-[var(--text-muted)]">
                    {log.entityType} · {log.actorUser?.email || "system"}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
