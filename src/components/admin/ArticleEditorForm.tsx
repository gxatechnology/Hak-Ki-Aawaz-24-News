"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { TipTapEditor } from "./TipTapEditor";
import { MediaPickerModal, PickedMediaAsset } from "./MediaPickerModal";
import { Eye, Save, Send, CheckCircle2, Clock, Archive, Trash2, Image as ImageIcon, Upload } from "lucide-react";

interface OptionItem {
  id: string;
  name: string;
  slug?: string;
}

interface MediaOption {
  id: string;
  fileName: string;
  publicUrl: string;
}

interface RevisionItem {
  id: string;
  revisionNo: number;
  status: string;
  headline: string;
  createdAt: string;
  editedBy?: { name: string } | null;
}

interface ArticleEditorFormProps {
  mode: "create" | "edit";
  articleId?: string;
  initialData?: {
    slug: string;
    status: string;
    primaryLanguage: "HI" | "EN";
    headline: string;
    subheadline: string;
    summary: string;
    bodyHtml: string;
    featuredImageId: string;
    imageCaption: string;
    imageCredit: string;
    videoEmbedUrl: string;
    categoryId: string;
    regionId: string;
    authorId: string;
    reporterId: string;
    isBreaking: boolean;
    isFeatured: boolean;
    isEditorsPick: boolean;
    seoTitle: string;
    seoDescription: string;
    seoKeywords: string;
    canonicalUrl: string;
    scheduledAt: string;
    enHeadline?: string;
    enSummary?: string;
    enBodyHtml?: string;
  };
  categories: OptionItem[];
  regions: OptionItem[];
  authors: OptionItem[];
  reporters: OptionItem[];
  mediaOptions: MediaOption[];
  revisions?: RevisionItem[];
  canPublish: boolean;
}

export function ArticleEditorForm({
  mode,
  articleId,
  initialData,
  categories,
  regions,
  authors,
  reporters,
  mediaOptions,
  revisions = [],
  canPublish,
}: ArticleEditorFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    slug: initialData?.slug || `news-${Date.now().toString(36)}`,
    status: initialData?.status || "DRAFT",
    primaryLanguage: initialData?.primaryLanguage || ("HI" as "HI" | "EN"),
    headline: initialData?.headline || "",
    subheadline: initialData?.subheadline || "",
    summary: initialData?.summary || "",
    bodyHtml: initialData?.bodyHtml || "<p></p>",
    featuredImageId: initialData?.featuredImageId || "",
    imageCaption: initialData?.imageCaption || "",
    imageCredit: initialData?.imageCredit || "",
    videoEmbedUrl: initialData?.videoEmbedUrl || "",
    categoryId: initialData?.categoryId || categories[0]?.id || "",
    regionId: initialData?.regionId || "",
    authorId: initialData?.authorId || authors[0]?.id || "",
    reporterId: initialData?.reporterId || "",
    isBreaking: initialData?.isBreaking || false,
    isFeatured: initialData?.isFeatured || false,
    isEditorsPick: initialData?.isEditorsPick || false,
    seoTitle: initialData?.seoTitle || "",
    seoDescription: initialData?.seoDescription || "",
    seoKeywords: initialData?.seoKeywords || "",
    canonicalUrl: initialData?.canonicalUrl || "",
    scheduledAt: initialData?.scheduledAt || "",
    enHeadline: initialData?.enHeadline || "",
    enSummary: initialData?.enSummary || "",
    enBodyHtml: initialData?.enBodyHtml || "",
  });

  const [showEnTab, setShowEnTab] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customMedia, setCustomMedia] = useState<PickedMediaAsset | null>(null);
  const [uploadingDrop, setUploadingDrop] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Autosave to localStorage every 5 seconds while editing
  useEffect(() => {
    const key = `hka_autosave_${articleId || "new"}`;
    const timer = setTimeout(() => {
      if (form.headline.trim()) {
        window.localStorage.setItem(key, JSON.stringify({ savedAt: new Date().toISOString(), form }));
        setAutosaveStatus(`Autosaved locally at ${new Date().toLocaleTimeString()}`);
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [form, articleId]);

  const submitWithStatus = async (targetStatus: string) => {
    setSaving(true);
    setMessage(null);
    try {
      const payload: Record<string, unknown> = {
        slug: form.slug.trim(),
        status: targetStatus,
        primaryLanguage: form.primaryLanguage,
        headline: form.headline,
        subheadline: form.subheadline || null,
        summary: form.summary || null,
        bodyHtml: form.bodyHtml,
        featuredImageId: form.featuredImageId || null,
        imageCaption: form.imageCaption || null,
        imageCredit: form.imageCredit || null,
        videoEmbedUrl: form.videoEmbedUrl || null,
        categoryId: form.categoryId,
        regionId: form.regionId || null,
        authorId: form.authorId,
        reporterId: form.reporterId || null,
        isBreaking: form.isBreaking,
        isFeatured: form.isFeatured,
        isEditorsPick: form.isEditorsPick,
        seoTitle: form.seoTitle || null,
        seoDescription: form.seoDescription || null,
        seoKeywords: form.seoKeywords || null,
        canonicalUrl: form.canonicalUrl || null,
        scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : null,
      };

      if (form.enHeadline.trim() && form.enBodyHtml.trim()) {
        payload.translationEn = {
          headline: form.enHeadline,
          summary: form.enSummary || null,
          bodyHtml: form.enBodyHtml,
        };
      }

      const url = mode === "create" ? "/api/admin/articles" : `/api/admin/articles/${articleId}`;
      const method = mode === "create" ? "POST" : "PATCH";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const detail = Array.isArray(data.issues)
          ? data.issues.map((i: { path?: string[]; message?: string }) => `${(i.path || []).join(".")}: ${i.message}`).join("; ")
          : "";
        setMessage({ type: "err", text: detail ? `${data.error}: ${detail}` : data.error || "Failed to save article" });
        setSaving(false);
        return;
      }

      setForm((prev) => ({ ...prev, status: data.article.status }));
      setMessage({ type: "ok", text: `Saved successfully (Status: ${data.article.status})` });
      if (mode === "create" && data.article?.id) {
        router.push(`/admin/articles/${data.article.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setMessage({ type: "err", text: "Network error saving article" });
    } finally {
      setSaving(false);
    }
  };

  const selectedMedia =
    customMedia?.id === form.featuredImageId
      ? customMedia
      : mediaOptions.find((m) => m.id === form.featuredImageId);

  const plainBody = (showEnTab ? form.enBodyHtml : form.bodyHtml)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const wordCount = plainBody ? plainBody.split(" ").length : 0;

  const handleDropUpload = async (file: File) => {
    setUploadingDrop(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("role", "ARTICLE_FEATURED");
    const res = await fetch("/api/admin/media", { method: "POST", body: fd });
    const d = await res.json();
    setUploadingDrop(false);
    if (res.ok && d.asset) {
      setCustomMedia(d.asset);
      setForm((prev) => ({ ...prev, featuredImageId: d.asset.id }));
      setMessage({ type: "ok", text: `Uploaded ${d.asset.fileName} as featured image.` });
    } else {
      setMessage({ type: "err", text: d.error || "Upload failed" });
    }
  };

  return (
    <div className="space-y-6">
      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(asset) => {
          setCustomMedia(asset);
          setForm((prev) => ({ ...prev, featuredImageId: asset.id }));
        }}
      />

      <div className="sticky top-12 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 p-3.5 shadow-sm backdrop-blur-xs">
        <div>
          <span className="rounded bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-bold">
            Status: {form.status}
          </span>
          {autosaveStatus && (
            <span className="ml-3 text-xs text-[var(--text-muted)]">{autosaveStatus}</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
          >
            <Eye className="h-3.5 w-3.5" />
            {showPreview ? "Close Preview" : "Preview"}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitWithStatus("DRAFT")}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--bg-subtle)]"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => submitWithStatus("IN_REVIEW")}
            className="inline-flex items-center gap-1.5 rounded bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            <Send className="h-3.5 w-3.5" />
            Submit for Review
          </button>
          {canPublish && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={() => submitWithStatus("APPROVED")}
                className="inline-flex items-center gap-1.5 rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Approve
              </button>
              {form.scheduledAt && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => submitWithStatus("SCHEDULED")}
                  className="inline-flex items-center gap-1.5 rounded bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Schedule
                </button>
              )}
              <button
                type="button"
                disabled={saving}
                onClick={() => submitWithStatus("PUBLISHED")}
                className="inline-flex items-center gap-1.5 rounded bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Publish Live
              </button>
              {mode === "edit" && articleId && (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      setSaving(true);
                      const r = await fetch(`/api/admin/articles/${articleId}`, { method: "DELETE" });
                      setSaving(false);
                      if (r.ok) {
                        setForm((p) => ({ ...p, status: "ARCHIVED" }));
                        setMessage({ type: "ok", text: "Article archived." });
                        router.refresh();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded border border-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                  >
                    <Archive className="h-3.5 w-3.5" />
                    Archive
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      if (!window.confirm("Permanently delete this article?")) return;
                      setSaving(true);
                      const r = await fetch(`/api/admin/articles/${articleId}?hard=true`, { method: "DELETE" });
                      setSaving(false);
                      if (r.ok) router.push("/admin/articles");
                    }}
                    className="inline-flex items-center gap-1.5 rounded border border-red-400 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {message && (
        <div
          role="status"
          className={`rounded-md border px-4 py-2.5 text-sm font-semibold ${
            message.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {showPreview && (
        <div className="rounded-xl border-2 border-[var(--accent-crimson)] bg-[var(--bg-surface)] p-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
            Live Editorial Preview
          </p>
          <h2 className="text-2xl font-extrabold">{form.headline || "(No headline)"}</h2>
          {form.summary && <p className="mt-2 font-medium text-[var(--text-secondary)]">{form.summary}</p>}
          {selectedMedia && (
            <img src={selectedMedia.publicUrl} alt={form.headline} className="mt-4 max-h-72 rounded-lg object-cover" />
          )}
          <div className="article-prose mt-4" dangerouslySetInnerHTML={{ __html: form.bodyHtml }} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] pb-2">
              <button
                type="button"
                onClick={() => setShowEnTab(false)}
                className={`rounded px-3 py-1 text-xs font-bold ${!showEnTab ? "bg-[var(--accent-crimson)] text-white" : "bg-[var(--bg-subtle)]"}`}
              >
                Primary (Hindi / Default)
              </button>
              <button
                type="button"
                onClick={() => setShowEnTab(true)}
                className={`rounded px-3 py-1 text-xs font-bold ${showEnTab ? "bg-[var(--accent-crimson)] text-white" : "bg-[var(--bg-subtle)]"}`}
              >
                Linked English Variant
              </button>
            </div>

            {!showEnTab ? (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold">Headline *</label>
                  <input
                    required
                    value={form.headline}
                    onChange={(e) => setForm({ ...form, headline: e.target.value })}
                    placeholder="मुख्य शीर्षक लिखें..."
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-base font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Subheadline</label>
                  <input
                    value={form.subheadline}
                    onChange={(e) => setForm({ ...form, subheadline: e.target.value })}
                    placeholder="उप-शीर्षक (वैकल्पिक)"
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Summary / Lead</label>
                  <textarea
                    rows={2}
                    value={form.summary}
                    onChange={(e) => setForm({ ...form, summary: e.target.value })}
                    placeholder="संक्षिप्त सारांश..."
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="block text-xs font-bold">Article Body (TipTap Rich Editor) *</label>
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">
                      {wordCount} words · {plainBody.length} chars
                    </span>
                  </div>
                  <TipTapEditor
                    value={form.bodyHtml}
                    onChange={(html) => setForm((prev) => ({ ...prev, bodyHtml: html }))}
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold">English Headline</label>
                  <input
                    value={form.enHeadline}
                    onChange={(e) => setForm({ ...form, enHeadline: e.target.value })}
                    placeholder="Optional English translated headline"
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-base font-bold"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">English Summary</label>
                  <textarea
                    rows={2}
                    value={form.enSummary}
                    onChange={(e) => setForm({ ...form, enSummary: e.target.value })}
                    className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">English Body</label>
                  <TipTapEditor
                    value={form.enBodyHtml}
                    onChange={(html) => setForm((prev) => ({ ...prev, enBodyHtml: html }))}
                    placeholder="Write English variant body..."
                  />
                </div>
              </>
            )}
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h3 className="text-sm font-bold">SEO &amp; OpenGraph Metadata</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">URL Slug *</label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-sm font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Canonical URL</label>
                <input
                  value={form.canonicalUrl}
                  onChange={(e) => setForm({ ...form, canonicalUrl: e.target.value })}
                  placeholder={`/article/${form.slug}`}
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">SEO Title</label>
                <input
                  value={form.seoTitle}
                  onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold">SEO Description</label>
                <textarea
                  rows={2}
                  value={form.seoDescription}
                  onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                  className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Search Result Preview
                </p>
                <p className="truncate text-sm font-bold text-blue-700">
                  {form.seoTitle || form.headline || "Article Title Preview | Hak Ki Aawaz 24 News"}
                </p>
                <p className="truncate text-[11px] text-emerald-700">
                  https://hakkiaawaz.in/article/{form.slug || "slug"}
                </p>
                <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                  {form.seoDescription || form.summary || "Search description will appear here based on summary or SEO metadata."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Metadata Column */}
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h3 className="text-sm font-bold">Classification &amp; Byline</h3>
            <div>
              <label className="mb-1 block text-xs font-semibold">Category *</label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Region / State / City</label>
              <select
                value={form.regionId}
                onChange={(e) => setForm({ ...form, regionId: e.target.value })}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
              >
                <option value="">-- None --</option>
                {regions.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Author *</label>
              <select
                value={form.authorId}
                onChange={(e) => setForm({ ...form, authorId: e.target.value })}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
              >
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Reporter</label>
              <select
                value={form.reporterId}
                onChange={(e) => setForm({ ...form, reporterId: e.target.value })}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
              >
                <option value="">-- Same as Author --</option>
                {reporters.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2 pt-2 text-xs font-semibold">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.isBreaking} onChange={(e) => setForm({ ...form, isBreaking: e.target.checked })} />
                Mark as Breaking News
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} />
                Featured Story
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={form.isEditorsPick} onChange={(e) => setForm({ ...form, isEditorsPick: e.target.checked })} />
                Editor&apos;s Pick
              </label>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">Schedule Publish Date/Time</label>
              <input
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-sm"
              />
            </div>
          </div>

          <div
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleDropUpload(f);
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">Featured Media</h3>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1 rounded bg-[var(--brand-navy)] px-2.5 py-1 text-[11px] font-bold text-white"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Browse Library
              </button>
            </div>

            {selectedMedia ? (
              <div className="relative overflow-hidden rounded border border-[var(--border-hairline)]">
                <img src={selectedMedia.publicUrl} alt={selectedMedia.fileName} className="aspect-video w-full object-cover object-top" />
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, featuredImageId: "" }))}
                  className="mt-1.5 w-full rounded bg-[var(--bg-subtle)] py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                >
                  Clear Selected Image
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-page)] p-5 text-center text-xs text-[var(--text-muted)] hover:border-[var(--accent-crimson)]">
                <Upload className="mb-1.5 h-5 w-5 text-[var(--accent-crimson)]" />
                <span>{uploadingDrop ? "Uploading..." : "Drag & drop image here or click to upload"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleDropUpload(f);
                  }}
                />
              </label>
            )}

            <input
              placeholder="Video Embed URL (optional YouTube link)"
              value={form.videoEmbedUrl}
              onChange={(e) => setForm({ ...form, videoEmbedUrl: e.target.value })}
              className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs"
            />
            <input
              placeholder="Image caption"
              value={form.imageCaption}
              onChange={(e) => setForm({ ...form, imageCaption: e.target.value })}
              className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs"
            />
            <input
              placeholder="Image credit"
              value={form.imageCredit}
              onChange={(e) => setForm({ ...form, imageCredit: e.target.value })}
              className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs"
            />
          </div>

          {revisions.length > 0 && (
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h3 className="mb-3 text-sm font-bold">Revision History</h3>
              <ul className="space-y-2 text-xs">
                {revisions.map((rev) => (
                  <li key={rev.id} className="border-b border-[var(--border-hairline)] pb-1.5 last:border-b-0">
                    <span className="font-bold">v{rev.revisionNo}</span> · {rev.status}
                    <p className="truncate text-[var(--text-muted)]">{rev.headline}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
