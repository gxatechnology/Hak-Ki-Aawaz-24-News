import React from "react";
import Link from "next/link";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";
import { ArticleCard } from "@/components/public/ArticleCard";
import { ARTICLE_CARD_SELECT } from "@/lib/services/public-data";

export const dynamic = "force-dynamic";

export default async function LatestNewsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page || "1"));
  const limit = 12;

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where: { status: ArticleStatus.PUBLISHED },
      select: ARTICLE_CARD_SELECT,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.article.count({ where: { status: ArticleStatus.PUBLISHED } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <PublicShell>
      <header className="mb-6 flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[var(--accent-crimson)] pb-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">ताज़ा खबरें · Latest News</h1>
        <span className="text-sm text-[var(--text-muted)]">{total} खबरें</span>
      </header>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
      {totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3">
          {page > 1 && (
            <Link href={`/latest?page=${page - 1}`} className="rounded border border-[var(--border-hairline)] px-4 py-2 text-sm font-semibold">
              ← पिछला
            </Link>
          )}
          <span className="text-sm text-[var(--text-muted)]">पेज {page} / {totalPages}</span>
          {page < totalPages && (
            <Link href={`/latest?page=${page + 1}`} className="rounded border border-[var(--border-hairline)] px-4 py-2 text-sm font-semibold">
              अगला →
            </Link>
          )}
        </nav>
      )}
    </PublicShell>
  );
}
