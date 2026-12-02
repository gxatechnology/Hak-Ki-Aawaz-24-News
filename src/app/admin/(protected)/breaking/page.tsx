"use client";

import React, { useEffect, useState } from "react";
import { Trash2, Zap } from "lucide-react";

interface BreakingItem {
  id: string;
  headline: string;
  articleId: string | null;
  customUrl: string | null;
  priority: number;
  isActive: boolean;
  startsAt: string | null;
  expiresAt: string | null;
  article?: { id: string; slug: string; headline: string } | null;
}

export default function BreakingNewsAdminPage() {
  const [items, setItems] = useState<BreakingItem[]>([]);
  const [articles, setArticles] = useState<Array<{ id: string; headline: string }>>([]);
  const [tickerConfig, setTickerConfig] = useState({
    enabled: true,
    speedSeconds: 32,
    pauseOnHover: true,
    labelHindi: "ब्रेकिंग न्यूज़",
    labelEnglish: "BREAKING",
  });
  const [newItem, setNewItem] = useState({
    headline: "",
    articleId: "",
    customUrl: "",
    priority: 50,
    isActive: true,
    startsAt: "",
    expiresAt: "",
  });
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [bRes, aRes] = await Promise.all([
      fetch("/api/admin/breaking"),
      fetch("/api/admin/articles?status=PUBLISHED&limit=30"),
    ]);
    if (bRes.ok) {
      const bd = await bRes.json();
      setItems(bd.items || []);
      if (bd.tickerConfig) setTickerConfig(bd.tickerConfig);
    }
    if (aRes.ok) {
      const ad = await aRes.json();
      setArticles(ad.items || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createBreaking = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/admin/breaking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headline: newItem.headline,
        articleId: newItem.articleId || null,
        customUrl: newItem.customUrl || null,
        priority: Number(newItem.priority),
        isActive: newItem.isActive,
        startsAt: newItem.startsAt ? new Date(newItem.startsAt).toISOString() : null,
        expiresAt: newItem.expiresAt ? new Date(newItem.expiresAt).toISOString() : null,
      }),
    });
    if (res.ok) {
      setNewItem({ headline: "", articleId: "", customUrl: "", priority: 50, isActive: true, startsAt: "", expiresAt: "" });
      setMsg("Breaking news item added.");
      load();
    } else {
      const d = await res.json();
      setMsg(d.error || "Failed to add item");
    }
  };

  const toggleActive = async (item: BreakingItem) => {
    await fetch("/api/admin/breaking", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isActive: !item.isActive }),
    });
    load();
  };

  const removeItem = async (id: string) => {
    await fetch(`/api/admin/breaking?id=${id}`, { method: "DELETE" });
    load();
  };

  const saveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/breaking", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "ticker_config", config: tickerConfig }),
    });
    if (res.ok) setMsg("Ticker configuration saved.");
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2">
        <Zap className="h-6 w-6 text-[var(--accent-crimson)]" />
        <h1 className="text-2xl font-extrabold">Breaking News Ticker Manager</h1>
      </div>

      {msg && (
        <div className="rounded border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form onSubmit={createBreaking} className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
          <h2 className="text-base font-bold">Add Breaking Headline</h2>
          <input
            required
            placeholder="Breaking headline (Hindi or English) *"
            value={newItem.headline}
            onChange={(e) => setNewItem({ ...newItem, headline: e.target.value })}
            className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Link to Published Article</label>
              <select
                value={newItem.articleId}
                onChange={(e) => {
                  const chosen = articles.find((a) => a.id === e.target.value);
                  setNewItem({
                    ...newItem,
                    articleId: e.target.value,
                    headline: newItem.headline || chosen?.headline || "",
                  });
                }}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-xs"
              >
                <option value="">-- Manual Headline / Custom URL --</option>
                {articles.map((a) => (
                  <option key={a.id} value={a.id}>{a.headline.slice(0, 80)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Priority (Higher = First)</label>
              <input
                type="number"
                value={newItem.priority}
                onChange={(e) => setNewItem({ ...newItem, priority: Number(e.target.value) })}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Starts At (Optional)</label>
              <input
                type="datetime-local"
                value={newItem.startsAt}
                onChange={(e) => setNewItem({ ...newItem, startsAt: e.target.value })}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Expires At (Optional)</label>
              <input
                type="datetime-local"
                value={newItem.expiresAt}
                onChange={(e) => setNewItem({ ...newItem, expiresAt: e.target.value })}
                className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs"
              />
            </div>
          </div>
          <button type="submit" className="rounded-md bg-[var(--accent-crimson)] px-5 py-2 text-xs font-bold text-white">
            Add Breaking Item
          </button>
        </form>

        <form onSubmit={saveConfig} className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
          <h2 className="text-base font-bold">Ticker Behavior Settings</h2>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={tickerConfig.enabled}
              onChange={(e) => setTickerConfig({ ...tickerConfig, enabled: e.target.checked })}
            />
            Enable Breaking News Ticker Globally
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold">
            <input
              type="checkbox"
              checked={tickerConfig.pauseOnHover}
              onChange={(e) => setTickerConfig({ ...tickerConfig, pauseOnHover: e.target.checked })}
            />
            Pause on Hover &amp; Focus
          </label>
          <div>
            <label className="mb-1 block text-xs font-semibold">Scroll Duration (seconds: 10–120)</label>
            <input
              type="number"
              min={10}
              max={120}
              value={tickerConfig.speedSeconds}
              onChange={(e) => setTickerConfig({ ...tickerConfig, speedSeconds: Number(e.target.value) })}
              className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Badge Label (Hindi)</label>
            <input
              value={tickerConfig.labelHindi}
              onChange={(e) => setTickerConfig({ ...tickerConfig, labelHindi: e.target.value })}
              className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-sm"
            />
          </div>
          <button type="submit" className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-bold">
            Save Ticker Settings
          </button>
        </form>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-4 text-base font-bold">Active &amp; Scheduled Items ({items.length})</h2>
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-page)] p-3 text-xs">
              <div className="min-w-0 flex-1">
                <p className="font-bold text-[var(--text-primary)]">{item.headline}</p>
                <p className="text-[var(--text-muted)]">
                  Priority: {item.priority}
                  {item.article ? ` · Linked: /article/${item.article.slug}` : ""}
                  {item.expiresAt ? ` · Expires: ${new Date(item.expiresAt).toLocaleString()}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleActive(item)}
                  className={`rounded px-3 py-1 font-bold ${item.isActive ? "bg-emerald-600 text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"}`}
                >
                  {item.isActive ? "Active" : "Disabled"}
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  className="rounded p-1.5 text-[var(--accent-crimson)] hover:bg-red-50"
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
