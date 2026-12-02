"use client";

import React, { useEffect, useState } from "react";
import { TipTapEditor } from "@/components/admin/TipTapEditor";
import { Trash2 } from "lucide-react";

interface RedirectRow {
  id: string;
  fromPath: string;
  toPath: string;
  statusCode: number;
  isActive: boolean;
  hitCount: number;
  notes?: string | null;
}

interface StaticPageRow {
  id: string;
  slug: string;
  title: string;
  hindiTitle?: string | null;
  bodyHtml: string;
  seoTitle?: string | null;
  seoDescription?: string | null;
}

export default function SeoAndLegalAdminPage() {
  const [redirects, setRedirects] = useState<RedirectRow[]>([]);
  const [pages, setPages] = useState<StaticPageRow[]>([]);
  const [selectedPage, setSelectedPage] = useState<StaticPageRow | null>(null);
  const [newRedir, setNewRedir] = useState({ fromPath: "/", toPath: "/", statusCode: 301, notes: "" });
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [rRes, lRes] = await Promise.all([
      fetch("/api/admin/operations?scope=redirects"),
      fetch("/api/admin/operations?scope=legal"),
    ]);
    if (rRes.ok) {
      const rd = await rRes.json();
      setRedirects(rd.redirects || []);
    }
    if (lRes.ok) {
      const ld = await lRes.json();
      setPages(ld.pages || []);
      if (!selectedPage && ld.pages?.[0]) setSelectedPage(ld.pages[0]);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "redirect", ...newRedir, statusCode: Number(newRedir.statusCode) }),
    });
    if (res.ok) {
      setNewRedir({ fromPath: "/", toPath: "/", statusCode: 301, notes: "" });
      setMsg("Redirect rule saved.");
      load();
    }
  };

  const deleteRedirect = async (id: string) => {
    await fetch(`/api/admin/operations?redirectId=${id}`, { method: "DELETE" });
    load();
  };

  const saveLegalPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPage) return;
    const res = await fetch("/api/admin/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: "legal",
        id: selectedPage.id,
        title: selectedPage.title,
        hindiTitle: selectedPage.hindiTitle,
        bodyHtml: selectedPage.bodyHtml,
        seoTitle: selectedPage.seoTitle,
        seoDescription: selectedPage.seoDescription,
      }),
    });
    if (res.ok) {
      setMsg(`Saved /${selectedPage.slug} page.`);
      load();
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold">SEO Redirects &amp; Legal Page Management</h1>
      {msg && <div className="rounded border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">{msg}</div>}

      <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="text-base font-bold">Legacy URL Redirect Registry</h2>
        <form onSubmit={addRedirect} className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-5">
          <input required placeholder="/old-path" value={newRedir.fromPath} onChange={(e) => setNewRedir({ ...newRedir, fromPath: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 font-mono" />
          <input required placeholder="/new-path" value={newRedir.toPath} onChange={(e) => setNewRedir({ ...newRedir, toPath: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 font-mono" />
          <select value={newRedir.statusCode} onChange={(e) => setNewRedir({ ...newRedir, statusCode: Number(e.target.value) })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2">
            <option value={301}>301 Permanent</option>
            <option value={302}>302 Temporary</option>
          </select>
          <input placeholder="Notes" value={newRedir.notes} onChange={(e) => setNewRedir({ ...newRedir, notes: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <button type="submit" className="rounded bg-[var(--accent-crimson)] px-4 py-2 font-bold text-white">+ Save Redirect</button>
        </form>

        <div className="space-y-2 text-xs">
          {redirects.map((r) => (
            <div key={r.id} className="flex items-center justify-between rounded border border-[var(--border-hairline)] p-3">
              <div>
                <span className="font-mono font-bold">{r.fromPath}</span> → <span className="font-mono text-[var(--accent-crimson)]">{r.toPath}</span>
                <span className="ml-2 rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 font-bold">{r.statusCode}</span>
                <span className="ml-2 text-[var(--text-muted)]">Hits: {r.hitCount}</span>
              </div>
              <button type="button" onClick={() => deleteRedirect(r.id)} className="text-red-600"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold">Legal &amp; Institutional Pages Editor</h2>
          <select
            value={selectedPage?.id || ""}
            onChange={(e) => setSelectedPage(pages.find((p) => p.id === e.target.value) || null)}
            className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 text-xs font-bold"
          >
            {pages.map((p) => (
              <option key={p.id} value={p.id}>/{p.slug} — {p.hindiTitle || p.title}</option>
            ))}
          </select>
        </div>

        {selectedPage && (
          <form onSubmit={saveLegalPage} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input value={selectedPage.title} onChange={(e) => setSelectedPage({ ...selectedPage, title: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 font-bold" />
              <input value={selectedPage.hindiTitle || ""} onChange={(e) => setSelectedPage({ ...selectedPage, hindiTitle: e.target.value })} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 font-bold" />
            </div>
            <TipTapEditor
              value={selectedPage.bodyHtml}
              onChange={(html) => setSelectedPage({ ...selectedPage, bodyHtml: html })}
            />
            <button type="submit" className="rounded bg-[var(--accent-crimson)] px-5 py-2 font-bold text-white">
              Save /{selectedPage.slug} Content
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
