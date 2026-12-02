import React from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { pickLocalizedName, type UiLocale } from "@/lib/i18n/taxonomy";

export interface ArticleCardData {
  id: string;
  slug: string;
  headline: string;
  subheadline?: string | null;
  summary?: string | null;
  publishedAt: Date | string | null;
  viewsCount: number;
  category: { name: string; slug: string; hindiName?: string | null };
  author: { name: string; slug: string };
  featuredImage?: {
    publicUrl: string;
    altText?: string | null;
    width?: number | null;
    height?: number | null;
  } | null;
}

export function formatHindiDate(dateVal: Date | string | null): string {
  if (!dateVal) return "";
  const d = typeof dateVal === "string" ? new Date(dateVal) : dateVal;
  return new Intl.DateTimeFormat("hi-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function ArticleCard({
  article,
  variant = "standard",
  relatedBullets = [],
  locale = "hi",
  mobileCompact = false,
  eager = false,
}: {
  article: ArticleCardData;
  variant?: "lead" | "standard" | "compact";
  relatedBullets?: ArticleCardData[];
  locale?: UiLocale;
  mobileCompact?: boolean;
  eager?: boolean;
}) {
  const cleanSummary =
    article.summary && article.summary.trim() !== article.headline.trim()
      ? article.summary.trim()
      : null;

  const catLabel = pickLocalizedName(article.category, locale);

  if (variant === "compact") {
    return (
      <article className="group border-b border-[var(--border-hairline)] pb-2.5 last:border-b-0 last:pb-0">
        <Link href={`/article/${article.slug}`} className="block">
          <div className="mb-1 flex items-center gap-2 text-[11px] font-bold tracking-wide text-[var(--accent-crimson)]">
            <span>{catLabel}</span>
            {article.publishedAt && (
              <span className="font-normal text-[var(--text-muted)]">
                · {formatHindiDate(article.publishedAt)}
              </span>
            )}
          </div>
          <h3 className="text-sm font-bold leading-snug text-[var(--text-primary)] transition group-hover:text-[var(--accent-crimson)]">
            {article.headline}
          </h3>
        </Link>
      </article>
    );
  }

  // Mobile horizontal compact layout for secondary / shelf cards (<sm only when mobileCompact is true)
  if (mobileCompact && variant === "standard") {
    return (
      <article className="group overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition hover:border-[var(--border-strong)]">
        <div className="flex flex-row sm:flex-col">
          <Link
            href={`/article/${article.slug}`}
            className="block w-32 shrink-0 overflow-hidden bg-[var(--bg-subtle)] sm:w-full"
          >
            <div className="relative h-full min-h-[84px] w-full aspect-[4/3] sm:aspect-[16/9] overflow-hidden bg-[var(--bg-subtle)]">
              {article.featuredImage?.publicUrl ? (
                <img
                  src={article.featuredImage.publicUrl}
                  alt={article.featuredImage.altText || article.headline}
                  width={article.featuredImage.width || 640}
                  height={article.featuredImage.height || 360}
                  loading={eager ? "eager" : "lazy"}
                  decoding="async"
                  className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--bg-subtle)] p-2 text-center">
                  <img src="/icon.png" alt="" width={28} height={28} className="h-7 w-7 opacity-60 object-contain" />
                  <span className="mt-1 hidden text-[10px] font-bold text-[var(--accent-crimson)] sm:inline">
                    {catLabel}
                  </span>
                </div>
              )}
              <span className="absolute left-2 top-2 hidden rounded bg-[var(--accent-crimson)] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-xs sm:inline-block">
                {catLabel}
              </span>
            </div>
          </Link>

          <div className="flex min-w-0 flex-1 flex-col justify-between p-2.5 sm:p-3.5">
            <div>
              <span className="mb-1 inline-block text-[10px] font-extrabold text-[var(--accent-crimson)] sm:hidden">
                {catLabel}
              </span>
              <Link href={`/article/${article.slug}`}>
                <h3 className="line-clamp-3 text-[13px] font-bold leading-snug text-[var(--text-primary)] transition group-hover:text-[var(--accent-crimson)] sm:text-[15px]">
                  {article.headline}
                </h3>
              </Link>
              {cleanSummary && (
                <p className="mt-1.5 hidden line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:block">
                  {cleanSummary}
                </p>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-1.5 text-[11px] text-[var(--text-muted)]">
              <span className="truncate font-medium">{article.author.name}</span>
              {article.publishedAt && (
                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  {formatHindiDate(article.publishedAt)}
                </span>
              )}
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition hover:border-[var(--border-strong)]">
      <Link href={`/article/${article.slug}`} className="block overflow-hidden">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[var(--bg-subtle)]">
          {article.featuredImage?.publicUrl ? (
            <img
              src={article.featuredImage.publicUrl}
              alt={article.featuredImage.altText || article.headline}
              width={article.featuredImage.width || 800}
              height={article.featuredImage.height || 450}
              loading={variant === "lead" || eager ? "eager" : "lazy"}
              fetchPriority={variant === "lead" ? "high" : undefined}
              decoding="async"
              className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full flex-col justify-between bg-[var(--bg-subtle)] p-4">
              <span className="inline-block w-fit rounded bg-[var(--accent-crimson)] px-2 py-0.5 text-[10px] font-bold text-white">
                {catLabel}
              </span>
              <p className="line-clamp-3 font-editorial text-sm font-bold text-[var(--text-primary)]">
                {article.headline}
              </p>
            </div>
          )}
          <span className="absolute left-2.5 top-2.5 rounded bg-[var(--accent-crimson)] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow-xs">
            {catLabel}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <Link href={`/article/${article.slug}`}>
          <h3
            className={`font-bold leading-snug text-[var(--text-primary)] transition group-hover:text-[var(--accent-crimson)] ${
              variant === "lead" ? "text-xl sm:text-2xl" : "line-clamp-3 text-[15px]"
            }`}
          >
            {article.headline}
          </h3>
        </Link>

        {cleanSummary && (
          <p
            className={`mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)] ${
              variant === "lead" ? "line-clamp-3 sm:text-sm" : "line-clamp-2"
            }`}
          >
            {cleanSummary}
          </p>
        )}

        {variant === "lead" && relatedBullets.length > 0 && (
          <ul className="mt-3 space-y-1.5 border-t border-[var(--border-hairline)] pt-2.5">
            {relatedBullets.map((b) => (
              <li key={b.id} className="flex items-start gap-2 text-xs leading-snug">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-crimson)]" />
                <Link
                  href={`/article/${b.slug}`}
                  className="line-clamp-1 font-semibold text-[var(--text-primary)] hover:text-[var(--accent-crimson)]"
                >
                  {b.headline}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2 text-[11px] text-[var(--text-muted)]">
          <span className="truncate font-medium">{article.author.name}</span>
          {article.publishedAt && (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {formatHindiDate(article.publishedAt)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
