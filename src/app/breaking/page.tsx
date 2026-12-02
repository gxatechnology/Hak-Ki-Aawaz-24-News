import React from "react";
import Link from "next/link";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";
import { ArticleCard } from "@/components/public/ArticleCard";
import { ARTICLE_CARD_SELECT } from "@/lib/services/public-data";
import { Zap } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BreakingNewsPage() {
  const now = new Date();
  const [tickerItems, breakingArticles] = await Promise.all([
    prisma.breakingNewsItem.findMany({
      where: {
        isActive: true,
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
        ],
      },
      include: { article: { select: { slug: true } } },
      orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
    }),
    prisma.article.findMany({
      where: { status: ArticleStatus.PUBLISHED, isBreaking: true },
      select: ARTICLE_CARD_SELECT,
      orderBy: { publishedAt: "desc" },
      take: 18,
    }),
  ]);

  return (
    <PublicShell>
      <header className="mb-6 border-b-2 border-[var(--accent-crimson)] pb-3">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
          <Zap className="h-4 w-4" aria-hidden="true" />
          <span>Live Breaking Desk</span>
        </div>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">ब्रेकिंग न्यूज़ · Breaking News</h1>
      </header>

      {tickerItems.length > 0 && (
        <section className="mb-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
            तत्काल अलर्ट · Breaking Alerts
          </h2>
          <ul className="space-y-2.5">
            {tickerItems.map((item) => {
              const href = item.article?.slug ? `/article/${item.article.slug}` : item.customUrl || "#";
              return (
                <li key={item.id} className="flex items-start gap-2.5 border-b border-[var(--border-hairline)] pb-2 last:border-b-0">
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--accent-crimson)]" />
                  <Link href={href} className="font-semibold text-[var(--text-primary)] hover:text-[var(--accent-crimson)]">
                    {item.headline}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {breakingArticles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
    </PublicShell>
  );
}
