"use client";

import React, { useEffect, useState } from "react";
import { Upload, Trash2, Search, Grid, List, X, Save, Copy } from "lucide-react";

interface MediaItem {
  id: string;
  fileName: string;
  publicUrl: string;
  mimeType: string;
  bytes: number;
  width?: number | null;
  height?: number | null;
  role: string;
  altText?: string | null;
  caption?: string | null;
  credit?: string | null;
  usageCount: number;
  isDuplicate: boolean;
}

export default function MediaLibraryPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [roleFilter, setRoleFilter] = useState("");
  const [mimeFilter, setMimeFilter] = useState("");
  const [q, setQ] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [uploading, setUploading] = useState(false);
  const [uploadRole, setUploadRole] = useState("ARTICLE_FEATURED");
  const [inspectItem, setInspectItem] = useState<MediaItem | null>(null);
  const [msg, setMsg] = useState("");

  const load = async (targetPage = page) => {
    const params = new URLSearchParams({ page: String(targetPage), limit: "24" });
    if (roleFilter) params.set("role", roleFilter);
    if (mimeFilter) params.set("mime", mimeFilter);
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/admin/media?${params.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setItems(d.items || []);
      setTotal(d.total || 0);
      setPage(d.page || 1);
      setTotalPages(d.totalPages || 1);
    }
  };

  useEffect(() => {
    load(1);
  }, [roleFilter, mimeFilter]);

  const uploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setMsg("");
    let uploaded = 0;
    const errs: string[] = [];
    for (const file of Array.from(fileList)) {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("role", uploadRole);
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const d = await res.json();
      if (res.ok) uploaded++;
      else errs.push(`${file.name}: ${d.error || "failed"}`);
    }
    setUploading(false);
    setMsg(
      errs.length > 0
        ? `Uploaded ${uploaded} file(s); errors: ${errs.join("; ")}`
        : `Uploaded ${uploaded} file(s) cleanly.`
    );
    load(1);
  };

  const saveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectItem) return;
    const res = await fetch("/api/admin/media", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: inspectItem.id,
        fileName: inspectItem.fileName,
        altText: inspectItem.altText,
        caption: inspectItem.caption,
        credit: inspectItem.credit,
        role: inspectItem.role,
      }),
    });
    if (res.ok) {
      setMsg(`Updated metadata for ${inspectItem.fileName}`);
      setInspectItem(null);
      load(page);
    }
  };

  const removeMedia = async (item: MediaItem) => {
    const confirmMsg =
      item.usageCount > 0
        ? `"${item.fileName}" is referenced in ${item.usageCount} record(s). Confirm force deletion?`
        : `Delete "${item.fileName}" permanently?`;
    if (!window.confirm(confirmMsg)) return;
    const res = await fetch(
      `/api/admin/media?id=${encodeURIComponent(item.id)}${item.usageCount > 0 ? "&force=true" : ""}`,
      { method: "DELETE" }
    );
    const d = await res.json();
    if (res.ok) {
      setMsg(`Deleted ${item.fileName}`);
      setInspectItem(null);
      load(page);
    } else {
      setMsg(d.error || "Delete failed");
    }
  };

  return (
    <div className="space-y-5">
      {/* Full Image Preview & Metadata Editor Lightbox Modal */}
      {inspectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-label="Media Asset Details">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
              <h2 className="truncate text-sm font-extrabold">{inspectItem.fileName}</h2>
              <button type="button" onClick={() => setInspectItem(null)} className="rounded p-1 hover:bg-[var(--bg-subtle)]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-2">
              <div className="space-y-2">
                <div className="overflow-hidden rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] p-2">
                  <img src={inspectItem.publicUrl} alt={inspectItem.altText || inspectItem.fileName} className="max-h-72 w-full object-contain" />
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {inspectItem.mimeType} · {Math.round(inspectItem.bytes / 1024)} KB
                  {inspectItem.width && inspectItem.height ? ` · ${inspectItem.width}×${inspectItem.height}px` : ""}
                  {` · Used in ${inspectItem.usageCount} record(s)`}
                </p>
              </div>
              <form onSubmit={saveMetadata} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold">Display Filename</label>
                  <input value={inspectItem.fileName} onChange={(e) => setInspectItem({ ...inspectItem, fileName: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5" />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Role</label>
                  <select value={inspectItem.role} onChange={(e) => setInspectItem({ ...inspectItem, role: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5">
                    <option value="ARTICLE_FEATURED">ARTICLE_FEATURED</option>
                    <option value="ARTICLE_INLINE">ARTICLE_INLINE</option>
                    <option value="ADVERTISEMENT">ADVERTISEMENT</option>
                    <option value="CERTIFICATION">CERTIFICATION</option>
                    <option value="BRAND">BRAND</option>
                    <option value="VIDEO_THUMBNAIL">VIDEO_THUMBNAIL</option>
                    <option value="GENERAL">GENERAL</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-bold">Alt Text</label>
                  <input value={inspectItem.altText || ""} onChange={(e) => setInspectItem({ ...inspectItem, altText: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5" />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Caption</label>
                  <input value={inspectItem.caption || ""} onChange={(e) => setInspectItem({ ...inspectItem, caption: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5" />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Credit</label>
                  <input value={inspectItem.credit || ""} onChange={(e) => setInspectItem({ ...inspectItem, credit: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5" />
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button type="submit" className="inline-flex items-center gap-1 rounded bg-[var(--accent-crimson)] px-4 py-2 font-bold text-white">
                    <Save className="h-3.5 w-3.5" /> Save Metadata
                  </button>
                  <button type="button" onClick={() => removeMedia(inspectItem)} className="inline-flex items-center gap-1 rounded border border-red-300 px-3 py-2 font-bold text-red-700 hover:bg-red-50">
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">Media Library ({total} Assets)</h1>
          <p className="text-xs text-[var(--text-muted)]">
            S3/Local validated storage · Safe SVG script blocking · Duplicate SHA-256 &amp; reference checks
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button type="button" onClick={() => setViewMode("grid")} className={`rounded border p-1.5 ${viewMode === "grid" ? "bg-[var(--accent-crimson)] text-white" : "bg-[var(--bg-surface)]"}`} aria-label="Grid view">
            <Grid className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setViewMode("list")} className={`rounded border p-1.5 ${viewMode === "list" ? "bg-[var(--accent-crimson)] text-white" : "bg-[var(--bg-surface)]"}`} aria-label="List view">
            <List className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Multi-file Drag & Drop Uploader */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          uploadFiles(e.dataTransfer.files);
        }}
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 text-xs"
      >
        <div>
          <p className="font-bold">Drag &amp; drop multiple images/PDFs here (JPG, PNG, WEBP, GIF, MP4, PDF)</p>
          <p className="text-[var(--text-muted)]">Active SVG script files are blocked automatically.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={uploadRole} onChange={(e) => setUploadRole(e.target.value)} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5">
            <option value="ARTICLE_FEATURED">ARTICLE_FEATURED</option>
            <option value="ADVERTISEMENT">ADVERTISEMENT</option>
            <option value="GENERAL">GENERAL</option>
          </select>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[var(--accent-crimson)] px-4 py-2 font-bold text-white">
            <Upload className="h-3.5 w-3.5" />
            {uploading ? "Uploading..." : "Select Files"}
            <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,application/pdf" className="sr-only" onChange={(e) => uploadFiles(e.target.files)} />
          </label>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-xs">
        <div className="flex flex-1 items-center gap-1.5">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") load(1); }}
            placeholder="Search filename, alt text, or caption..."
            className="w-full max-w-sm rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5"
          />
          <button type="button" onClick={() => load(1)} className="inline-flex items-center gap-1 rounded bg-[var(--brand-navy)] px-3 py-1.5 font-bold text-white">
            <Search className="h-3.5 w-3.5" /> Search
          </button>
        </div>
        <select value={mimeFilter} onChange={(e) => setMimeFilter(e.target.value)} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5">
          <option value="">All Formats</option>
          <option value="image">Images</option>
          <option value="video">Videos</option>
          <option value="pdf">PDFs</option>
        </select>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5">
          <option value="">All Roles</option>
          <option value="ARTICLE_FEATURED">ARTICLE_FEATURED</option>
          <option value="ADVERTISEMENT">ADVERTISEMENT</option>
          <option value="CERTIFICATION">CERTIFICATION</option>
          <option value="BRAND">BRAND</option>
          <option value="VIDEO_THUMBNAIL">VIDEO_THUMBNAIL</option>
          <option value="GENERAL">GENERAL</option>
        </select>
      </div>

      {msg && <p className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">{msg}</p>}

      {viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {items.map((m) => (
            <div key={m.id} className="group overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <button
                type="button"
                onClick={() => setInspectItem(m)}
                className="relative block aspect-video w-full overflow-hidden bg-[var(--bg-subtle)]"
              >
                <img src={m.publicUrl} alt={m.altText || m.fileName} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />
                {m.isDuplicate && (
                  <span className="absolute left-1.5 top-1.5 rounded bg-amber-600 px-1.5 py-0.5 text-[9px] font-bold text-white">DUP</span>
                )}
                {m.usageCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 rounded bg-emerald-700 px-1.5 py-0.5 text-[9px] font-bold text-white">
                    Used ({m.usageCount})
                  </span>
                )}
              </button>
              <div className="p-2 text-[11px]">
                <p className="truncate font-bold">{m.fileName}</p>
                <p className="text-[var(--text-muted)]">
                  {Math.round(m.bytes / 1024)} KB {m.width && m.height ? `· ${m.width}×${m.height}` : ""}
                </p>
                <div className="mt-1.5 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(m.publicUrl)}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent-crimson)] hover:underline"
                  >
                    <Copy className="h-3 w-3" /> URL
                  </button>
                  <button type="button" onClick={() => removeMedia(m)} aria-label={`Delete ${m.fileName}`} className="text-[var(--text-muted)] hover:text-red-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] uppercase text-[var(--text-muted)]">
              <tr>
                <th className="w-16 px-3 py-2.5">Preview</th>
                <th className="px-3 py-2.5">File &amp; Alt Text</th>
                <th className="px-3 py-2.5">Role / Type</th>
                <th className="px-3 py-2.5">Size &amp; Dimensions</th>
                <th className="px-3 py-2.5">Usage</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {items.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2">
                    <img src={m.publicUrl} alt="" className="h-10 w-14 rounded object-cover" />
                  </td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => setInspectItem(m)} className="font-bold hover:text-[var(--accent-crimson)]">
                      {m.fileName}
                    </button>
                    <p className="text-[11px] text-[var(--text-muted)]">{m.altText || "—"}</p>
                  </td>
                  <td className="px-3 py-2">{m.role} · {m.mimeType}</td>
                  <td className="px-3 py-2">{Math.round(m.bytes / 1024)} KB {m.width && m.height ? `(${m.width}×${m.height})` : ""}</td>
                  <td className="px-3 py-2">{m.usageCount} {m.isDuplicate ? "· Duplicate Hash" : ""}</td>
                  <td className="px-3 py-2 text-right space-x-2">
                    <button type="button" onClick={() => setInspectItem(m)} className="font-bold text-[var(--accent-crimson)]">Inspect</button>
                    <button type="button" onClick={() => removeMedia(m)} className="font-bold text-red-700">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 text-xs">
          <button type="button" disabled={page <= 1} onClick={() => load(page - 1)} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-bold disabled:opacity-40">
            ← Previous
          </button>
          <span className="font-semibold">Page {page} / {totalPages}</span>
          <button type="button" disabled={page >= totalPages} onClick={() => load(page + 1)} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 font-bold disabled:opacity-40">
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
