import React from "react";
import { notFound } from "next/navigation";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";
import { ArticleCard } from "@/components/public/ArticleCard";
import { ARTICLE_CARD_SELECT } from "@/lib/services/public-data";
import { UserCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AuthorProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const author = await prisma.author.findUnique({ where: { slug } });
  if (!author) notFound();

  const [articles, totalCount] = await Promise.all([
    prisma.article.findMany({
      where: { authorId: author.id, status: ArticleStatus.PUBLISHED },
      select: ARTICLE_CARD_SELECT,
      orderBy: { publishedAt: "desc" },
      take: 24,
    }),
    prisma.article.count({
      where: { authorId: author.id, status: ArticleStatus.PUBLISHED },
    }),
  ]);

  return (
    <PublicShell>
      <header className="mb-8 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--accent-crimson-soft)] text-[var(--accent-crimson)]">
            <UserCheck className="h-8 w-8" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
              {author.designation || "Editorial Correspondent"}
            </p>
            <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">{author.name}</h1>
            <p className="text-sm text-[var(--text-muted)]">
              प्रकाशित रिपोर्ट: {totalCount}
            </p>
          </div>
        </div>
        {author.bio && <p className="mt-4 text-sm text-[var(--text-secondary)]">{author.bio}</p>}
      </header>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => (
          <ArticleCard key={a.id} article={a} />
        ))}
      </div>
    </PublicShell>
  );
}
