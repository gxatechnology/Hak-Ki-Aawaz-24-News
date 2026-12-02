"use client";

import React, { useEffect, useState } from "react";

interface Cat { id: string; slug: string; name: string; parent?: { name: string } | null; _count: { primaryArticles: number } }
interface Reg { id: string; slug: string; name: string; type: string; _count: { articles: number } }
interface Tag { id: string; slug: string; name: string; _count: { articles: number } }
interface Auth { id: string; slug: string; name: string; designation?: string | null; _count: { articles: number } }

export default function TaxonomyAdminPage() {
  const [tab, setTab] = useState<"categories" | "regions" | "tags" | "authors">("categories");
  const [data, setData] = useState<{ categories: Cat[]; regions: Reg[]; tags: Tag[]; authors: Auth[]; reporters: Auth[] }>({
    categories: [],
    regions: [],
    tags: [],
    authors: [],
    reporters: [],
  });
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [regionType, setRegionType] = useState("CITY");
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/taxonomy");
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const createEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const entity =
      tab === "categories" ? "category" : tab === "regions" ? "region" : tab === "tags" ? "tag" : "author";
    const res = await fetch("/api/admin/taxonomy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity, name, slug, type: regionType }),
    });
    const out = await res.json();
    if (res.ok) {
      setName("");
      setSlug("");
      setMsg(`Created ${entity} successfully.`);
      load();
    } else {
      setMsg(out.error || "Failed to create record");
    }
  };

  const deleteEntity = async (entity: "category" | "tag", id: string) => {
    setMsg("");
    const res = await fetch(`/api/admin/taxonomy?entity=${entity}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const out = await res.json();
    if (res.ok) {
      setMsg(`Deleted ${entity}.`);
      load();
    } else {
      setMsg(out.error || `Cannot delete ${entity}`);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Categories, Regions, Tags &amp; Authors</h1>
      <div className="flex flex-wrap gap-2">
        {(["categories", "regions", "tags", "authors"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-md px-4 py-1.5 text-xs font-bold uppercase ${
              tab === t ? "bg-[var(--accent-crimson)] text-white" : "border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {msg && <p className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">{msg}</p>}

      <form onSubmit={createEntity} className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-xs">
        <div>
          <label className="mb-1 block font-bold">Name</label>
          <input required value={name} onChange={(e) => { setName(e.target.value); if (!slug) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-")); }} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5" />
        </div>
        <div>
          <label className="mb-1 block font-bold">Slug</label>
          <input required value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5 font-mono" />
        </div>
        {tab === "regions" && (
          <div>
            <label className="mb-1 block font-bold">Type</label>
            <select value={regionType} onChange={(e) => setRegionType(e.target.value)} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-1.5">
              <option value="STATE">STATE</option>
              <option value="CITY">CITY</option>
              <option value="REGION">REGION</option>
            </select>
          </div>
        )}
        <button type="submit" className="rounded bg-[var(--accent-crimson)] px-4 py-1.5 font-bold text-white">
          + Add {tab.slice(0, -1)}
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Slug</th>
              <th className="px-4 py-2.5">Meta / Parent</th>
              <th className="px-4 py-2.5">Articles</th>
              <th className="px-4 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {tab === "categories" && data.categories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2 font-bold">{c.name}</td>
                <td className="px-4 py-2 font-mono">{c.slug}</td>
                <td className="px-4 py-2">{c.parent?.name || "—"}</td>
                <td className="px-4 py-2">{c._count.primaryArticles}</td>
                <td className="px-4 py-2 text-right">
                  {c._count.primaryArticles === 0 && (
                    <button type="button" onClick={() => deleteEntity("category", c.id)} className="font-bold text-red-700 hover:underline">
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {tab === "regions" && data.regions.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2 font-bold">{r.name}</td>
                <td className="px-4 py-2 font-mono">{r.slug}</td>
                <td className="px-4 py-2">{r.type}</td>
                <td className="px-4 py-2">{r._count.articles}</td>
                <td className="px-4 py-2 text-right text-[var(--text-muted)]">—</td>
              </tr>
            ))}
            {tab === "tags" && data.tags.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-2 font-bold">{t.name}</td>
                <td className="px-4 py-2 font-mono">{t.slug}</td>
                <td className="px-4 py-2">Tag</td>
                <td className="px-4 py-2">{t._count.articles}</td>
                <td className="px-4 py-2 text-right">
                  <button type="button" onClick={() => deleteEntity("tag", t.id)} className="font-bold text-red-700 hover:underline">
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {tab === "authors" && data.authors.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2 font-bold">{a.name}</td>
                <td className="px-4 py-2 font-mono">{a.slug}</td>
                <td className="px-4 py-2">{a.designation || "Author"}</td>
                <td className="px-4 py-2">{a._count.articles}</td>
                <td className="px-4 py-2 text-right text-[var(--text-muted)]">—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
