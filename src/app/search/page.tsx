import React from "react";
import Link from "next/link";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";
import { ArticleCard } from "@/components/public/ArticleCard";
import { ARTICLE_CARD_SELECT } from "@/lib/services/public-data";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const page = Math.max(1, Number(sp.page || "1"));
  const limit = 12;

  const where = {
    status: ArticleStatus.PUBLISHED,
    ...(q
      ? {
          OR: [
            { headline: { contains: q, mode: "insensitive" as const } },
            { summary: { contains: q, mode: "insensitive" as const } },
            { bodyText: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      select: ARTICLE_CARD_SELECT,
      orderBy: { publishedAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.article.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <PublicShell>
      <header className="mb-6 border-b-2 border-[var(--accent-crimson)] pb-4">
        <h1 className="text-2xl font-extrabold sm:text-3xl">खोज परिणाम · Search</h1>
        <form action="/search" method="GET" className="mt-4 flex max-w-xl">
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="विषय, शहर या शीर्षक लिखें..."
            className="flex-1 rounded-l-md border border-r-0 border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-r-md bg-[var(--accent-crimson)] px-5 py-2 text-sm font-semibold text-white"
          >
            खोजें
          </button>
        </form>
        {q && (
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            &ldquo;{q}&rdquo; के लिए {total} परिणाम मिले
          </p>
        )}
      </header>

      {articles.length === 0 ? (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
          कोई मिलती-जुलती खबर नहीं मिली। कृपया अन्य कीवर्ड आज़माएं।
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <ArticleCard key={a.id} article={a} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3">
          {page > 1 && (
            <Link
              href={`/search?q=${encodeURIComponent(q)}&page=${page - 1}`}
              className="rounded border border-[var(--border-hairline)] px-4 py-2 text-sm font-semibold"
            >
              ← पिछला
            </Link>
          )}
          <span className="text-sm text-[var(--text-muted)]">पेज {page} / {totalPages}</span>
          {page < totalPages && (
            <Link
              href={`/search?q=${encodeURIComponent(q)}&page=${page + 1}`}
              className="rounded border border-[var(--border-hairline)] px-4 py-2 text-sm font-semibold"
            >
              अगला →
            </Link>
          )}
        </nav>
      )}
    </PublicShell>
  );
}
