"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Eye, CheckSquare } from "lucide-react";

export interface AdminArticleRow {
  id: string;
  slug: string;
  headline: string;
  status: string;
  isBreaking: boolean;
  isFeatured: boolean;
  viewsCount: number;
  publishedAt: string | null;
  categoryName: string;
  authorName: string;
  thumbnailUrl: string | null;
}

export function ArticlesTableClient({
  articles,
  canPublish,
}: {
  articles: AdminArticleRow[];
  canPublish: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const allSelected = articles.length > 0 && selected.length === articles.length;
  const toggleAll = () => {
    setSelected(allSelected ? [] : articles.map((a) => a.id));
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const runBulk = async (action: string) => {
    if (selected.length === 0) return;
    if (
      (action === "hard_delete" || action === "archive") &&
      !window.confirm(`Confirm bulk ${action.replace("_", " ")} for ${selected.length} article(s)?`)
    ) {
      return;
    }
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/articles/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: selected, action }),
    });
    const d = await res.json();
    setBusy(false);
    if (res.ok) {
      setMsg(`Updated ${d.affected} article(s).`);
      setSelected([]);
      router.refresh();
    } else {
      setMsg(d.error || "Bulk action failed");
    }
  };

  return (
    <div className="space-y-3">
      {msg && (
        <div className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
          {msg}
        </div>
      )}

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-crimson)] bg-[var(--accent-crimson-soft)] px-4 py-2.5 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[var(--accent-crimson)]">
            <CheckSquare className="h-4 w-4" />
            {selected.length} selected
          </span>
          <div className="flex flex-wrap gap-1.5">
            {canPublish && (
              <button
                type="button"
                disabled={busy}
                onClick={() => runBulk("publish")}
                className="rounded bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
              >
                Publish
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => runBulk("breaking_on")}
              className="rounded bg-[var(--accent-crimson)] px-2.5 py-1 font-bold text-white"
            >
              Mark Breaking
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => runBulk("featured_on")}
              className="rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-bold"
            >
              Feature
            </button>
            {canPublish && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runBulk("archive")}
                  className="rounded border border-amber-400 bg-amber-50 px-2.5 py-1 font-bold text-amber-800"
                >
                  Archive
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => runBulk("hard_delete")}
                  className="rounded border border-red-400 bg-red-50 px-2.5 py-1 font-bold text-red-700"
                >
                  Delete
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:block">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="w-10 px-3 py-3">
                <input type="checkbox" checked={allSelected} onChange={toggleAll} aria-label="Select all articles" />
              </th>
              <th className="w-16 px-2 py-3">Thumb</th>
              <th className="px-3 py-3">Headline &amp; URL</th>
              <th className="px-3 py-3">Category</th>
              <th className="px-3 py-3">Author</th>
              <th className="px-3 py-3">Published</th>
              <th className="px-3 py-3">Views</th>
              <th className="px-3 py-3">Status / Flags</th>
              <th className="px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {articles.map((art) => (
              <tr key={art.id} className="hover:bg-[var(--bg-subtle)]/40">
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={selected.includes(art.id)}
                    onChange={() => toggleOne(art.id)}
                    aria-label={`Select ${art.headline}`}
                  />
                </td>
                <td className="px-2 py-2.5">
                  <div className="h-9 w-14 overflow-hidden rounded bg-[var(--bg-subtle)]">
                    {art.thumbnailUrl ? (
                      <img src={art.thumbnailUrl} alt="" className="h-full w-full object-cover object-top" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-[10px] font-bold text-[var(--text-muted)]">
                        —
                      </div>
                    )}
                  </div>
                </td>
                <td className="max-w-sm px-3 py-2.5">
                  <Link href={`/admin/articles/${art.id}`} className="line-clamp-2 font-bold text-[var(--text-primary)] hover:text-[var(--accent-crimson)]">
                    {art.headline}
                  </Link>
                  <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">/article/{art.slug}</p>
                </td>
                <td className="px-3 py-2.5 font-medium">{art.categoryName}</td>
                <td className="px-3 py-2.5">{art.authorName}</td>
                <td className="px-3 py-2.5 whitespace-nowrap text-[var(--text-muted)]">
                  {art.publishedAt
                    ? new Intl.DateTimeFormat("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        timeZone: "Asia/Kolkata",
                      }).format(new Date(art.publishedAt))
                    : "Draft"}
                </td>
                <td className="px-3 py-2.5 font-mono font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3 w-3 text-[var(--text-muted)]" />
                    {art.viewsCount}
                  </span>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-bold">{art.status}</span>
                    {art.isBreaking && <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">BREAKING</span>}
                    {art.isFeatured && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">FEATURED</span>}
                  </div>
                </td>
                <td className="px-3 py-2.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <Link href={`/admin/articles/${art.id}`} className="font-bold text-[var(--accent-crimson)] hover:underline">
                      Edit
                    </Link>
                    {art.status === "PUBLISHED" && (
                      <Link href={`/article/${art.slug}`} target="_blank" className="text-[var(--text-muted)] hover:text-[var(--text-primary)]" title="View Public">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Touch-Friendly Cards */}
      <div className="space-y-3 md:hidden">
        {articles.map((art) => (
          <div key={art.id} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 space-y-2">
            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                checked={selected.includes(art.id)}
                onChange={() => toggleOne(art.id)}
                className="mt-1"
              />
              {art.thumbnailUrl && (
                <img src={art.thumbnailUrl} alt="" className="h-14 w-20 shrink-0 rounded object-cover object-top" />
              )}
              <div className="min-w-0 flex-1">
                <Link href={`/admin/articles/${art.id}`} className="line-clamp-2 text-xs font-bold text-[var(--text-primary)]">
                  {art.headline}
                </Link>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {art.categoryName} · {art.authorName} · {art.viewsCount} views
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-[var(--border-hairline)] pt-2 text-[11px]">
              <div className="flex items-center gap-1">
                <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 font-bold">{art.status}</span>
                {art.isBreaking && <span className="rounded bg-red-100 px-1.5 py-0.5 font-bold text-red-700">BREAKING</span>}
              </div>
              <div className="flex items-center gap-3">
                <Link href={`/admin/articles/${art.id}`} className="font-bold text-[var(--accent-crimson)]">
                  Edit
                </Link>
                {art.status === "PUBLISHED" && (
                  <Link href={`/article/${art.slug}`} target="_blank" className="text-[var(--text-muted)]">
                    View
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
