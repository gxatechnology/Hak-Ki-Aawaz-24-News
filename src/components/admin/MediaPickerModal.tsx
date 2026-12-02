"use client";

import React, { useEffect, useState } from "react";
import { Search, Upload, X, Check } from "lucide-react";

export interface PickedMediaAsset {
  id: string;
  fileName: string;
  publicUrl: string;
  altText?: string | null;
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  defaultRole = "ARTICLE_FEATURED",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (asset: PickedMediaAsset) => void;
  defaultRole?: "ARTICLE_FEATURED" | "ADVERTISEMENT" | "GENERAL";
}) {
  const [items, setItems] = useState<PickedMediaAsset[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState("");

  const fetchMedia = async (queryText = q) => {
    setLoading(true);
    const params = new URLSearchParams({ limit: "24" });
    if (queryText.trim()) params.set("q", queryText.trim());
    const res = await fetch(`/api/admin/media?${params.toString()}`);
    if (res.ok) {
      const d = await res.json();
      setItems(d.items || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (open) fetchMedia("");
  }, [open]);

  if (!open) return null;

  const uploadFile = async (file: File) => {
    setUploading(true);
    setErr("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("role", defaultRole);
    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    const d = await res.json();
    setUploading(false);
    if (res.ok && d.asset) {
      onSelect(d.asset);
      onClose();
    } else {
      setErr(d.error || "Upload failed");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Visual Media Picker">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
          <h3 className="text-sm font-extrabold">Visual Media Picker</h3>
          <button type="button" onClick={onClose} aria-label="Close picker" className="rounded p-1 hover:bg-[var(--bg-subtle)]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-2.5 text-xs">
          <div className="flex flex-1 items-center gap-1.5">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); fetchMedia(q); } }}
              placeholder="Search image filename or alt text..."
              className="w-full max-w-xs rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5"
            />
            <button
              type="button"
              onClick={() => fetchMedia(q)}
              className="inline-flex items-center gap-1 rounded bg-[var(--brand-navy)] px-3 py-1.5 font-bold text-white"
            >
              <Search className="h-3.5 w-3.5" />
              Search
            </button>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded bg-[var(--accent-crimson)] px-3 py-1.5 font-bold text-white">
            <Upload className="h-3.5 w-3.5" />
            <span>{uploading ? "Uploading..." : "Upload Image"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadFile(f);
              }}
            />
          </label>
        </div>

        {err && <p className="bg-red-50 px-4 py-2 text-xs font-bold text-red-700">{err}</p>}

        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <p className="py-10 text-center text-xs text-[var(--text-muted)]">Loading media assets...</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    onClose();
                  }}
                  className="group overflow-hidden rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] text-left transition hover:border-[var(--accent-crimson)]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-subtle)]">
                    <img src={item.publicUrl} alt={item.altText || item.fileName} className="h-full w-full object-cover" />
                    <span className="absolute right-1.5 top-1.5 hidden rounded-full bg-[var(--accent-crimson)] p-1 text-white group-hover:block">
                      <Check className="h-3 w-3" />
                    </span>
                  </div>
                  <p className="truncate px-2 py-1 text-[10px] font-medium">{item.fileName}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
