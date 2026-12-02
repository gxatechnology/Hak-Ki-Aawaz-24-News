import React from "react";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";

export async function StaticContentPage({
  slug,
  fallbackTitle,
}: {
  slug: string;
  fallbackTitle: string;
}) {
  const page = await prisma.staticPage.findUnique({ where: { slug } });
  return (
    <PublicShell>
      <article className="mx-auto max-w-4xl rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <header className="mb-6 border-b border-[var(--border-hairline)] pb-4">
          <h1 className="text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            {page?.hindiTitle || page?.title || fallbackTitle}
          </h1>
          {page?.lastUpdatedAt && (
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              अंतिम अपडेट:{" "}
              {new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(
                page.lastUpdatedAt
              )}
            </p>
          )}
        </header>
        {page?.bodyHtml ? (
          <div
            className="article-prose"
            dangerouslySetInnerHTML={{ __html: page.bodyHtml }}
          />
        ) : (
          <p className="text-sm text-[var(--text-secondary)]">{fallbackTitle}</p>
        )}
      </article>
    </PublicShell>
  );
}
