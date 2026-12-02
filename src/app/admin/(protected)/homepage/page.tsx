"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  Monitor,
  Smartphone,
  RotateCcw,
  Save,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  Pin,
  Eye,
  EyeOff,
  Search,
  X,
  RefreshCw,
} from "lucide-react";
import {
  HomepageSectionsRenderer,
  HomepageRenderPayload,
} from "@/components/public/HomepageSectionsRenderer";

interface SectionBlock {
  sectionKey: string;
  title: string;
  hindiTitle: string | null;
  layoutVariant:
    | "hero-split"
    | "grid-3"
    | "grid-4"
    | "list-compact"
    | "video-shelf"
    | "live-tv-split"
    | "ad-banner"
    | "newsletter-cta"
    | "regional-tabs";
  isEnabled: boolean;
  sortOrder: number;
  storyCount: number;
  categorySlug: string | null;
  regionSlug: string | null;
  pinnedSlugs: string[];
  selectedSlugs: string[];
  adSlotKey: string | null;
}

interface LayoutVersion {
  id: string;
  versionNo: number;
  label: string;
  status: string;
  publishedAt: string | null;
  sections: SectionBlock[];
}

interface CategoryOption {
  slug: string;
  name: string;
  hindiName?: string | null;
  _count?: { primaryArticles: number };
}

interface ArticleOption {
  slug: string;
  headline: string;
  publishedAt?: string | null;
  category: { name: string; slug: string };
  featuredImage?: { publicUrl: string } | null;
}

const AD_SLOTS = [
  "",
  "HOMEPAGE_MAIN_TOP",
  "HOMEPAGE_IN_FEED",
  "HOMEPAGE_MID",
  "SIDEBAR_UPPER",
  "SIDEBAR_LOWER",
  "FOOTER_TOP",
];

const VARIANT_OPTIONS: Array<{ value: SectionBlock["layoutVariant"]; label: string }> = [
  { value: "hero-split", label: "Hero + 2x2 + Latest Rail" },
  { value: "grid-3", label: "3-Column Story Grid" },
  { value: "grid-4", label: "4-Column Story Grid" },
  { value: "list-compact", label: "Compact 5-Card Strip" },
  { value: "regional-tabs", label: "Regional Spotlight Grid" },
  { value: "live-tv-split", label: "Live TV + Video Split" },
  { value: "video-shelf", label: "Video Shelf Only" },
  { value: "ad-banner", label: "Advertisement Banner" },
  { value: "newsletter-cta", label: "Newsletter Briefing Box" },
];

function SortableSectionRow({
  section,
  idx,
  totalCount,
  categories,
  articleLookup,
  onChange,
  onMove,
  onOpenPinPicker,
}: {
  section: SectionBlock;
  idx: number;
  totalCount: number;
  categories: CategoryOption[];
  articleLookup: Map<string, ArticleOption>;
  onChange: (updated: SectionBlock) => void;
  onMove: (idx: number, dir: -1 | 1) => void;
  onOpenPinPicker: (secIdx: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({
    id: section.sectionKey,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isAd = section.layoutVariant === "ad-banner";
  const isSpecial =
    section.layoutVariant === "newsletter-cta" || section.layoutVariant === "live-tv-split";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border p-3.5 transition ${
        section.isEnabled
          ? "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          : "border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] opacity-75"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag ${section.title}`}
          className="cursor-grab rounded p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => onMove(idx, -1)}
            aria-label={`Move ${section.title} up`}
            className="rounded border border-[var(--border-hairline)] p-1 text-[var(--text-secondary)] disabled:opacity-30 hover:bg-[var(--bg-subtle)]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={idx === totalCount - 1}
            onClick={() => onMove(idx, 1)}
            aria-label={`Move ${section.title} down`}
            className="rounded border border-[var(--border-hairline)] p-1 text-[var(--text-secondary)] disabled:opacity-30 hover:bg-[var(--bg-subtle)]"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="min-w-0 flex-1 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input
            value={section.hindiTitle || ""}
            onChange={(e) => onChange({ ...section, hindiTitle: e.target.value || null })}
            placeholder="Hindi Heading"
            className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-xs font-bold"
          />
          <input
            value={section.title}
            onChange={(e) => onChange({ ...section, title: e.target.value })}
            aria-label="English Section Title"
            placeholder="English Label"
            className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-xs"
          />
          <select
            value={section.layoutVariant}
            onChange={(e) =>
              onChange({ ...section, layoutVariant: e.target.value as SectionBlock["layoutVariant"] })
            }
            aria-label="Layout variant"
            className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-1 text-xs font-semibold"
          >
            {VARIANT_OPTIONS.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onChange({ ...section, isEnabled: !section.isEnabled })}
          className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-bold ${
            section.isEnabled
              ? "bg-emerald-100 text-emerald-800"
              : "bg-gray-200 text-gray-700"
          }`}
        >
          {section.isEnabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {section.isEnabled ? "Visible" : "Hidden"}
        </button>
      </div>

      {/* Category Feed / Ad Slot / Story Count / Pinned Stories Visual Controls */}
      <div className="mt-2.5 flex flex-wrap items-center gap-2.5 pl-8 text-xs">
        {!isAd && !isSpecial && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">Feed:</span>
            <select
              value={section.categorySlug || ""}
              onChange={(e) => onChange({ ...section, categorySlug: e.target.value || null })}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1 text-xs"
            >
              <option value="">Auto / Featured &amp; Latest</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.hindiName || c.name} ({c.name})
                  {c._count ? ` — ${c._count.primaryArticles}` : ""}
                </option>
              ))}
            </select>
          </div>
        )}

        {(isAd || !isSpecial) && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">Ad Slot:</span>
            <select
              value={section.adSlotKey || ""}
              onChange={(e) => onChange({ ...section, adSlotKey: e.target.value || null })}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-1 text-xs"
            >
              {AD_SLOTS.map((s) => (
                <option key={s || "none"} value={s}>
                  {s || "-- No Ad --"}
                </option>
              ))}
            </select>
          </div>
        )}

        {!isAd && section.layoutVariant !== "newsletter-cta" && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--text-muted)]">Stories:</span>
            <input
              type="number"
              min={1}
              max={12}
              value={section.storyCount}
              onChange={(e) => onChange({ ...section, storyCount: Math.max(1, Number(e.target.value)) })}
              className="w-14 rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2 py-1 text-xs"
            />
          </div>
        )}

        {!isAd && !isSpecial && (
          <button
            type="button"
            onClick={() => onOpenPinPicker(idx)}
            className="inline-flex items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--bg-page)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--accent-crimson)]"
          >
            <Pin className="h-3.5 w-3.5 text-[var(--accent-crimson)]" />
            Pin Stories ({section.pinnedSlugs.length})
          </button>
        )}
      </div>

      {/* Pinned Article Visual Thumbnails Preview */}
      {section.pinnedSlugs.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2 pl-8">
          {section.pinnedSlugs.map((slug) => {
            const art = articleLookup.get(slug);
            return (
              <div
                key={slug}
                className="inline-flex items-center gap-2 rounded border border-[var(--accent-crimson)]/40 bg-[var(--accent-crimson-soft)] px-2 py-1 text-[11px]"
              >
                {art?.featuredImage?.publicUrl && (
                  <img src={art.featuredImage.publicUrl} alt="" className="h-5 w-7 rounded object-cover" />
                )}
                <span className="max-w-[200px] truncate font-semibold">
                  {art?.headline || slug}
                </span>
                <button
                  type="button"
                  aria-label={`Unpin ${slug}`}
                  onClick={() =>
                    onChange({
                      ...section,
                      pinnedSlugs: section.pinnedSlugs.filter((x) => x !== slug),
                    })
                  }
                  className="text-red-700 hover:text-red-900"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function HomepageBuilderPage() {
  const [versions, setVersions] = useState<LayoutVersion[]>([]);
  const [sections, setSections] = useState<SectionBlock[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [articles, setArticles] = useState<ArticleOption[]>([]);
  const [label, setLabel] = useState("Editorial Layout Update");
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">("desktop");
  const [previewData, setPreviewData] = useState<HomepageRenderPayload | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [pinModalSecIdx, setPinModalSecIdx] = useState<number | null>(null);
  const [pinQuery, setPinQuery] = useState("");
  const [msg, setMsg] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const articleLookup = useMemo(() => {
    const m = new Map<string, ArticleOption>();
    for (const a of articles) m.set(a.slug, a);
    return m;
  }, [articles]);

  const load = async () => {
    const res = await fetch("/api/admin/homepage");
    if (res.ok) {
      const d = await res.json();
      setVersions(d.versions || []);
      setCategories(d.categories || []);
      setArticles(d.recentArticles || []);
      const active =
        d.versions?.find((v: LayoutVersion) => v.status === "DRAFT") ||
        d.versions?.find((v: LayoutVersion) => v.status === "PUBLISHED") ||
        d.versions?.[0];
      if (active) {
        setSections(active.sections);
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  const refreshLivePreview = async (targetSections = sections) => {
    if (targetSections.length === 0) return;
    setPreviewLoading(true);
    try {
      const res = await fetch("/api/admin/homepage/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: targetSections.map((s, idx) => ({ ...s, sortOrder: idx })),
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setPreviewData(d.preview);
      }
    } finally {
      setPreviewLoading(false);
    }
  };

  useEffect(() => {
    if (sections.length === 0) return;
    const t = setTimeout(() => {
      refreshLivePreview(sections);
    }, 350);
    return () => clearTimeout(t);
  }, [sections]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSections((items) => {
      const oldIdx = items.findIndex((i) => i.sectionKey === active.id);
      const newIdx = items.findIndex((i) => i.sectionKey === over.id);
      return arrayMove(items, oldIdx, newIdx).map((s, idx) => ({ ...s, sortOrder: idx }));
    });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= sections.length) return;
    setSections((items) => arrayMove(items, idx, nextIdx).map((s, i) => ({ ...s, sortOrder: i })));
  };

  const saveLayout = async (action: "save_draft" | "publish") => {
    setMsg("");
    const enabledCount = sections.filter((s) => s.isEnabled).length;
    if (action === "publish" && enabledCount === 0) {
      setMsg("Validation error: At least one visible section must be enabled before publishing.");
      return;
    }
    const res = await fetch("/api/admin/homepage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label,
        action,
        sections: sections.map((s, idx) => ({ ...s, sortOrder: idx })),
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg(action === "publish" ? `Published layout v${d.version.versionNo}!` : `Saved draft v${d.version.versionNo}.`);
      load();
    } else {
      setMsg(d.error || "Failed to save layout");
    }
  };

  const restoreVersion = async (versionId: string) => {
    const res = await fetch("/api/admin/homepage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore", versionId }),
    });
    if (res.ok) {
      setMsg("Previous layout restored and published.");
      load();
    }
  };

  const filteredArticles = useMemo(() => {
    const q = pinQuery.trim().toLowerCase();
    if (!q) return articles.slice(0, 24);
    return articles
      .filter(
        (a) =>
          a.headline.toLowerCase().includes(q) ||
          a.category.name.toLowerCase().includes(q) ||
          a.slug.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [articles, pinQuery]);

  return (
    <div className="space-y-6">
      {/* Pinned Article Visual Picker Modal */}
      {pinModalSecIdx !== null && sections[pinModalSecIdx] && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Pin Articles to Section">
          <div className="flex max-h-[82vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3">
              <h3 className="text-sm font-extrabold">
                Pin Stories to &ldquo;{sections[pinModalSecIdx]!.hindiTitle || sections[pinModalSecIdx]!.title}&rdquo;
              </h3>
              <button type="button" onClick={() => setPinModalSecIdx(null)} className="rounded p-1 hover:bg-[var(--bg-subtle)]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-page)] px-4 py-2.5">
              <div className="flex items-center gap-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5">
                <Search className="h-4 w-4 text-[var(--text-muted)]" />
                <input
                  value={pinQuery}
                  onChange={(e) => setPinQuery(e.target.value)}
                  placeholder="Search published headlines or categories..."
                  className="w-full bg-transparent text-xs focus:outline-none"
                />
              </div>
            </div>
            <div className="flex-1 divide-y divide-[var(--border-hairline)] overflow-y-auto p-3">
              {filteredArticles.map((art) => {
                const sec = sections[pinModalSecIdx]!;
                const pinned = sec.pinnedSlugs.includes(art.slug);
                return (
                  <div key={art.slug} className="flex items-center justify-between gap-3 py-2">
                    <div className="flex min-w-0 items-center gap-3">
                      {art.featuredImage?.publicUrl && (
                        <img src={art.featuredImage.publicUrl} alt="" className="h-10 w-14 shrink-0 rounded object-cover" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{art.headline}</p>
                        <p className="text-[11px] text-[var(--text-muted)]">{art.category.name}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextPinned = pinned
                          ? sec.pinnedSlugs.filter((s) => s !== art.slug)
                          : [...sec.pinnedSlugs, art.slug];
                        setSections((prev) =>
                          prev.map((p, i) => (i === pinModalSecIdx ? { ...p, pinnedSlugs: nextPinned } : p))
                        );
                      }}
                      className={`shrink-0 rounded px-3 py-1 text-xs font-bold ${
                        pinned
                          ? "bg-[var(--accent-crimson)] text-white"
                          : "border border-[var(--border-strong)] hover:border-[var(--accent-crimson)]"
                      }`}
                    >
                      {pinned ? "Pinned ✓" : "Pin"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <div>
          <h1 className="text-xl font-extrabold sm:text-2xl">Real Visual Homepage Builder</h1>
          <p className="text-xs text-[var(--text-muted)] sm:text-sm">
            Drag &amp; drop blocks, pick categories and pinned stories visually, and inspect live rendered Desktop &amp; Mobile previews before publishing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Layout version label"
            className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs"
          />
          <button
            type="button"
            onClick={() => saveLayout("save_draft")}
            className="inline-flex items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => saveLayout("publish")}
            className="inline-flex items-center gap-1.5 rounded bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Publish Layout
          </button>
        </div>
      </div>

      {msg && (
        <div className="rounded border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Visual Block Controls */}
        <div className="space-y-3 xl:col-span-6">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={sections.map((s) => s.sectionKey)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2.5">
                {sections.map((sec, idx) => (
                  <SortableSectionRow
                    key={sec.sectionKey}
                    section={sec}
                    idx={idx}
                    totalCount={sections.length}
                    categories={categories}
                    articleLookup={articleLookup}
                    onChange={(updated) => {
                      setSections((prev) => prev.map((p, i) => (i === idx ? updated : p)));
                    }}
                    onMove={moveSection}
                    onOpenPinPicker={(i) => {
                      setPinQuery("");
                      setPinModalSecIdx(i);
                    }}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <h2 className="mb-3 text-sm font-bold">Layout Version History</h2>
            <ul className="space-y-2 text-xs">
              {versions.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2 last:border-b-0">
                  <div>
                    <p className="font-bold">v{v.versionNo} · {v.status}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{v.label}</p>
                  </div>
                  {v.status !== "PUBLISHED" && (
                    <button
                      type="button"
                      onClick={() => restoreVersion(v.id)}
                      className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] px-2 py-1 text-[11px] font-semibold hover:bg-[var(--bg-subtle)]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restore
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: Actual Rendered Public-Component Preview */}
        <aside className="xl:col-span-6">
          <div className="sticky top-14 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
              <div>
                <h2 className="text-sm font-extrabold">Live Rendered Public Preview</h2>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Rendered using production homepage components &amp; draft layout config
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => refreshLivePreview(sections)}
                  className="rounded border border-[var(--border-hairline)] p-1.5 text-xs hover:bg-[var(--bg-subtle)]"
                  title="Refresh preview"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${previewLoading ? "animate-spin" : ""}`} />
                </button>
                <div className="inline-flex rounded border border-[var(--border-hairline)] text-xs">
                  <button
                    type="button"
                    onClick={() => setPreviewMode("desktop")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 font-bold ${previewMode === "desktop" ? "bg-[var(--accent-crimson)] text-white" : ""}`}
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode("mobile")}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 font-bold ${previewMode === "mobile" ? "bg-[var(--accent-crimson)] text-white" : ""}`}
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Mobile
                  </button>
                </div>
              </div>
            </div>

            <div className="max-h-[75vh] overflow-y-auto rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3">
              {previewData ? (
                <div
                  className={`mx-auto transition-all ${
                    previewMode === "mobile"
                      ? "max-w-[390px] rounded-xl border-4 border-[var(--brand-navy)] bg-[var(--bg-page)] p-2.5 shadow-md"
                      : "w-full"
                  }`}
                >
                  <HomepageSectionsRenderer data={previewData} locale="hi" disableTrackingAds />
                </div>
              ) : (
                <p className="py-12 text-center text-xs text-[var(--text-muted)]">
                  Generating live visual preview...
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
