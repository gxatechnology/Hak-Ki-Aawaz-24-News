import React from "react";
import Link from "next/link";
import { ArticleStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/security/session";
import { hasPermission, PERMISSIONS } from "@/lib/security/rbac";
import { ArticlesTableClient } from "@/components/admin/ArticlesTableClient";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

const STATUS_TABS = ["ALL", "DRAFT", "IN_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "ARCHIVED"] as const;

export default async function AdminArticlesListPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    q?: string;
    categoryId?: string;
    authorId?: string;
    from?: string;
    to?: string;
    sort?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const canPublish = Boolean(
    user && hasPermission(user.roleCode, PERMISSIONS.ARTICLES_PUBLISH, user.permissions)
  );

  const activeStatus =
    sp.status && STATUS_TABS.includes(sp.status as (typeof STATUS_TABS)[number])
      ? sp.status
      : "ALL";
  const q = sp.q?.trim() || "";
  const categoryId = sp.categoryId?.trim() || "";
  const authorId = sp.authorId?.trim() || "";
  const from = sp.from?.trim() || "";
  const to = sp.to?.trim() || "";
  const sort = sp.sort || "published_desc";
  const page = Math.max(1, Number(sp.page || "1"));
  const limit = 20;

  const where: Prisma.ArticleWhereInput = {
    ...(activeStatus !== "ALL" ? { status: activeStatus as ArticleStatus } : {}),
    ...(categoryId ? { categoryId } : {}),
    ...(authorId ? { authorId } : {}),
    ...(from || to
      ? {
          publishedAt: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59Z`) } : {}),
          },
        }
      : {}),
    ...(q
      ? {
          OR: [
            { headline: { contains: q, mode: "insensitive" } },
            { slug: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const orderBy: Prisma.ArticleOrderByWithRelationInput[] =
    sort === "views_desc"
      ? [{ viewsCount: "desc" }, { updatedAt: "desc" }]
      : sort === "published_asc"
      ? [{ publishedAt: "asc" }]
      : sort === "updated_desc"
      ? [{ updatedAt: "desc" }]
      : [{ publishedAt: "desc" }, { updatedAt: "desc" }];

  const [articles, total, categories, authors] = await Promise.all([
    prisma.article.findMany({
      where,
      include: {
        category: { select: { name: true } },
        author: { select: { name: true } },
        featuredImage: { select: { publicUrl: true } },
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.article.count({ where }),
    prisma.category.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.author.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const buildQs = (overrides: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const merged: Record<string, string | number | undefined> = {
      status: activeStatus,
      q: q || undefined,
      categoryId: categoryId || undefined,
      authorId: authorId || undefined,
      from: from || undefined,
      to: to || undefined,
      sort,
      page,
      ...overrides,
    };
    for (const [k, v] of Object.entries(merged)) {
      if (v !== undefined && String(v) !== "") p.set(k, String(v));
    }
    return `/admin/articles?${p.toString()}`;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">All News &amp; Editorial Workflow</h1>
          <p className="text-xs text-[var(--text-muted)] sm:text-sm">{total} matching articles</p>
        </div>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-crimson)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-crimson-hover)]"
        >
          <Plus className="h-4 w-4" />
          Create Article
        </Link>
      </div>

      {/* Status Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {STATUS_TABS.map((st) => (
          <Link
            key={st}
            href={buildQs({ status: st, page: 1 })}
            className={`rounded-md px-3 py-1.5 text-xs font-bold ${
              activeStatus === st
                ? "bg-[var(--accent-crimson)] text-white"
                : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
            }`}
          >
            {st}
          </Link>
        ))}
      </div>

      {/* Multi-Facet Search & Filter Bar */}
      <form
        action="/admin/articles"
        method="GET"
        className="grid grid-cols-1 gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs sm:grid-cols-2 lg:grid-cols-6"
      >
        <input type="hidden" name="status" value={activeStatus} />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search headline or slug..."
          className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 lg:col-span-2"
        />
        <select
          name="categoryId"
          defaultValue={categoryId}
          className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1.5"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select
          name="authorId"
          defaultValue={authorId}
          className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1.5"
        >
          <option value="">All Authors</option>
          {authors.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>
        <select
          name="sort"
          defaultValue={sort}
          className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1.5"
        >
          <option value="published_desc">Newest Published</option>
          <option value="updated_desc">Recently Updated</option>
          <option value="views_desc">Most Viewed</option>
          <option value="published_asc">Oldest First</option>
        </select>
        <div className="flex gap-1.5">
          <input
            type="date"
            name="from"
            defaultValue={from}
            aria-label="Published from date"
            className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-1.5"
          />
          <button type="submit" className="shrink-0 rounded bg-[var(--accent-crimson)] px-3 py-1.5 font-bold text-white">
            Apply
          </button>
        </div>
      </form>

      <ArticlesTableClient
        canPublish={canPublish}
        articles={articles.map((a) => ({
          id: a.id,
          slug: a.slug,
          headline: a.headline,
          status: a.status,
          isBreaking: a.isBreaking,
          isFeatured: a.isFeatured,
          viewsCount: a.viewsCount,
          publishedAt: a.publishedAt ? a.publishedAt.toISOString() : null,
          categoryName: a.category.name,
          authorName: a.author.name,
          thumbnailUrl: a.featuredImage?.publicUrl || null,
        }))}
      />

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-xs">
          {page > 1 && (
            <Link href={buildQs({ page: page - 1 })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-semibold">
              ← Previous
            </Link>
          )}
          <span className="font-semibold">Page {page} / {totalPages}</span>
          {page < totalPages && (
            <Link href={buildQs({ page: page + 1 })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-semibold">
              Next →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
