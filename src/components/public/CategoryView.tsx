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

export async function CategoryView({ slug, pageNum }: { slug: string; pageNum: number }) {
  const locale = await getServerUiLocale();
  const category = await prisma.category.findUnique({
    where: { slug },
    include: { parent: true, children: true },
  });
  if (!category || !category.isActive) {
    await resolveRedirectOrNotFound(`/category/${slug}`);
    return null;
  }

  const limit = 12;
  const page = Math.max(1, pageNum);
  const where = {
    status: ArticleStatus.PUBLISHED,
    OR: [{ categoryId: category.id }, { category: { parentId: category.id } }],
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
        <nav aria-label="Breadcrumb" className="mb-1.5 flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <Link href="/" className="hover:text-[var(--accent-crimson)]">
            {locale === "hi" ? "होम" : "Home"}
          </Link>
          <span>/</span>
          {category.parent && (
            <>
              <Link href={`/category/${category.parent.slug}`} className="hover:text-[var(--accent-crimson)]">
                {pickLocalizedName(category.parent, locale)}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="font-semibold text-[var(--accent-crimson)]">{pickLocalizedName(category, locale)}</span>
        </nav>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            {pickLocalizedName(category, locale)}
          </h1>
          <span className="text-sm font-medium text-[var(--text-muted)]">
            {total} खबरें · पेज {page} / {totalPages}
          </span>
        </div>
        {category.children.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {category.children.map((ch) => (
              <Link
                key={ch.id}
                href={`/category/${ch.slug}`}
                className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-semibold hover:border-[var(--accent-crimson)]"
              >
                {pickLocalizedName(ch, locale)}
              </Link>
            ))}
          </div>
        )}
      </header>

      {articles.length === 0 ? (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
          इस श्रेणी में अभी कोई प्रकाशित खबर उपलब्ध नहीं है।
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((art) => (
            <ArticleCard key={art.id} article={art} locale={locale} mobileCompact eager />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-3">
          {page > 1 && (
            <Link
              href={page === 2 ? `/category/${slug}` : `/category/${slug}/page/${page - 1}`}
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold hover:border-[var(--accent-crimson)]"
            >
              ← पिछला
            </Link>
          )}
          <span className="text-sm font-medium text-[var(--text-muted)]">
            पेज {page} / {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={`/category/${slug}/page/${page + 1}`}
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold hover:border-[var(--accent-crimson)]"
            >
              अगला →
            </Link>
          )}
        </nav>
      )}
    </PublicShell>
  );
}
