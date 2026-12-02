import React from "react";
import Link from "next/link";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";
import { ArticleCard } from "@/components/public/ArticleCard";
import { ARTICLE_CARD_SELECT } from "@/lib/services/public-data";
import { resolveRedirectOrNotFound } from "@/lib/services/redirects";
import { getServerUiLocale } from "@/lib/i18n/server-locale";
import { pickLocalizedName } from "@/lib/i18n/taxonomy";

export async function RegionNewsView({
  slug,
  pageNum,
  kind,
}: {
  slug: string;
  pageNum: number;
  kind: "state" | "city";
}) {
  const locale = await getServerUiLocale();
  const region = await prisma.region.findUnique({
    where: { slug },
    include: { parent: true, children: true },
  });
  if (!region) {
    await resolveRedirectOrNotFound(`/${kind}/${slug}`);
    return null;
  }

  const limit = 12;
  const where = {
    status: ArticleStatus.PUBLISHED,
    OR: [{ regionId: region.id }, { region: { parentId: region.id } }, { category: { slug } }],
  };

  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where,
      select: ARTICLE_CARD_SELECT,
      orderBy: { publishedAt: "desc" },
      skip: (pageNum - 1) * limit,
      take: limit,
    }),
    prisma.article.count({ where }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <PublicShell>
      <header className="mb-6 border-b-2 border-[var(--accent-crimson)] pb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
          {kind === "city" ? "शहर विशेष · City News" : "राज्य समाचार · State News"}
        </p>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-extrabold sm:text-3xl">{pickLocalizedName(region, locale)}</h1>
          <span className="text-sm text-[var(--text-muted)]">{total} खबरें</span>
        </div>
        {region.children.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {region.children.map((c) => (
              <Link
                key={c.id}
                href={`/city/${c.slug}`}
                className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold hover:border-[var(--accent-crimson)]"
              >
                {pickLocalizedName(c, locale)}
              </Link>
            ))}
          </div>
        )}
      </header>

      {articles.length === 0 ? (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
          इस क्षेत्र की खबरें जल्द ही उपलब्ध होंगी।
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <ArticleCard key={a.id} article={a} locale={locale} mobileCompact eager />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav className="mt-8 flex items-center justify-center gap-3">
          {pageNum > 1 && (
            <Link
              href={`/${kind}/${slug}?page=${pageNum - 1}`}
              className="rounded border border-[var(--border-hairline)] px-4 py-2 text-sm font-semibold"
            >
              ← पिछला
            </Link>
          )}
          <span className="text-sm text-[var(--text-muted)]">
            पेज {pageNum} / {totalPages}
          </span>
          {pageNum < totalPages && (
            <Link
              href={`/${kind}/${slug}?page=${pageNum + 1}`}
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
