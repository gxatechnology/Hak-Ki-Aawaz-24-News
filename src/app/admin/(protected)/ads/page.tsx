"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Megaphone, Pencil, Trash2, Image as ImageIcon, X } from "lucide-react";
import { MediaPickerModal } from "@/components/admin/MediaPickerModal";

interface Placement {
  id: string;
  campaignId: string;
  slot: string;
  title: string;
  creativeMediaId?: string | null;
  creativeUrl?: string | null;
  creativeMedia?: { publicUrl: string } | null;
  altText?: string | null;
  destinationUrl?: string | null;
  destinationStatus: string;
  desktopSize: string;
  mobileSize: string;
  priority: number;
  isNonClickable: boolean;
  isActive: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  impressionsCount: number;
  clicksCount: number;
  campaign: { name: string; advertiser: { name: string } };
}

const SLOTS = [
  "HEADER_TOP",
  "HOMEPAGE_MAIN_TOP",
  "HOMEPAGE_IN_FEED",
  "HOMEPAGE_MID",
  "SIDEBAR_UPPER",
  "SIDEBAR_LOWER",
  "ARTICLE_INLINE",
  "CATEGORY_TOP",
  "FOOTER_TOP",
];

export default function AdsAdminPage() {
  const [advertisers, setAdvertisers] = useState<Array<{ id: string; name: string; contactPhone?: string | null }>>([]);
  const [campaigns, setCampaigns] = useState<Array<{ id: string; name: string; advertiser: { name: string } }>>([]);
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const [form, setForm] = useState({
    campaignId: "",
    slot: "HOMEPAGE_MAIN_TOP",
    title: "",
    destinationUrl: "https://",
    isNonClickable: false,
    creativeMediaId: "",
    creativeUrl: "",
    desktopSize: "728x90",
    mobileSize: "320x100",
    priority: 0,
    startsAt: "",
    endsAt: "",
    isActive: true,
  });

  const [advForm, setAdvForm] = useState({
    name: "",
    contactName: "",
    contactPhone: "",
    websiteUrl: "",
  });
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/admin/ads");
    if (res.ok) {
      const d = await res.json();
      setAdvertisers(d.advertisers || []);
      setCampaigns(d.campaigns || []);
      setPlacements(d.placements || []);
      if (!form.campaignId && d.campaigns?.[0]?.id) {
        setForm((prev) => ({ ...prev, campaignId: d.campaigns[0].id }));
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({
      campaignId: campaigns[0]?.id || "",
      slot: "HOMEPAGE_MAIN_TOP",
      title: "",
      destinationUrl: "https://",
      isNonClickable: false,
      creativeMediaId: "",
      creativeUrl: "",
      desktopSize: "728x90",
      mobileSize: "320x100",
      priority: 0,
      startsAt: "",
      endsAt: "",
      isActive: true,
    });
  };

  const createAdvertiser = async (e: React.FormEvent) => {
    e.preventDefault();
    const resAdv = await fetch("/api/admin/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entity: "advertiser", ...advForm }),
    });
    const d = await resAdv.json();
    if (resAdv.ok) {
      await fetch("/api/admin/ads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entity: "campaign", advertiserId: d.advertiser.id, name: `${advForm.name} Campaign` }),
      });
      setAdvForm({ name: "", contactName: "", contactPhone: "", websiteUrl: "" });
      setMsg("Advertiser & campaign created.");
      load();
    } else {
      setMsg(d.error || "Failed to add advertiser");
    }
  };

  const savePlacement = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const payload = {
      ...form,
      ...(editingId ? { id: editingId } : {}),
      creativeMediaId: form.creativeMediaId || null,
      creativeUrl: form.creativeUrl || null,
      destinationUrl: form.isNonClickable ? null : form.destinationUrl,
      startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
      endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
    };

    const res = await fetch("/api/admin/ads", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (res.ok) {
      setMsg(d.warning || (editingId ? "Placement updated." : "Ad placement created."));
      resetForm();
      load();
    } else {
      setMsg(d.error || "Failed to save ad placement");
    }
  };

  const startEdit = (p: Placement) => {
    setEditingId(p.id);
    setForm({
      campaignId: p.campaignId,
      slot: p.slot,
      title: p.title,
      destinationUrl: p.destinationUrl || "",
      isNonClickable: p.isNonClickable,
      creativeMediaId: p.creativeMediaId || "",
      creativeUrl: p.creativeMedia?.publicUrl || p.creativeUrl || "",
      desktopSize: p.desktopSize,
      mobileSize: p.mobileSize,
      priority: p.priority,
      startsAt: p.startsAt ? p.startsAt.slice(0, 16) : "",
      endsAt: p.endsAt ? p.endsAt.slice(0, 16) : "",
      isActive: p.isActive,
    });
  };

  const toggleAd = async (p: Placement) => {
    const res = await fetch("/api/admin/ads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, isActive: !p.isActive }),
    });
    const d = await res.json();
    if (d.warning) setMsg(d.warning);
    load();
  };

  const deleteAd = async (id: string) => {
    if (!window.confirm("Delete this advertisement placement?")) return;
    const res = await fetch(`/api/admin/ads?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setMsg("Placement deleted.");
      load();
    }
  };

  return (
    <div className="space-y-6">
      <MediaPickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        defaultRole="ADVERTISEMENT"
        onSelect={(asset) => {
          setForm((prev) => ({
            ...prev,
            creativeMediaId: asset.id,
            creativeUrl: asset.publicUrl,
          }));
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Megaphone className="h-6 w-6 text-[var(--accent-crimson)]" />
          <div>
            <h1 className="text-xl font-extrabold sm:text-2xl">Advertisement Campaign Manager</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Placeholder links (#, example.com) remain disabled automatically until a valid HTTPS destination or approved non-clickable house banner flag is set.
            </p>
          </div>
        </div>
      </div>

      {msg && (
        <div className="rounded border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-bold text-amber-900">
          {msg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Placement Form + Live Banner Preview */}
        <form onSubmit={savePlacement} className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-xs lg:col-span-8">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold">
              {editingId ? "Edit Ad Placement" : "Create Ad Placement"}
            </h2>
            {editingId && (
              <button type="button" onClick={resetForm} className="inline-flex items-center gap-1 text-red-700 hover:underline">
                <X className="h-3.5 w-3.5" /> Cancel Edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              required
              value={form.campaignId}
              onChange={(e) => setForm({ ...form, campaignId: e.target.value })}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>{c.advertiser.name} — {c.name}</option>
              ))}
            </select>
            <select
              value={form.slot}
              onChange={(e) => setForm({ ...form, slot: e.target.value })}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2"
            >
              {SLOTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <input
              required
              placeholder="Placement Title *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2"
            />
            <input
              required={!form.isNonClickable}
              disabled={form.isNonClickable}
              placeholder="Destination URL (https://...) *"
              value={form.destinationUrl}
              onChange={(e) => setForm({ ...form, destinationUrl: e.target.value })}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 disabled:opacity-50"
            />

            <div className="sm:col-span-2 flex flex-wrap gap-2">
              <input
                placeholder="Creative Image URL or pick from library"
                value={form.creativeUrl}
                onChange={(e) => setForm({ ...form, creativeUrl: e.target.value, creativeMediaId: "" })}
                className="min-w-0 flex-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2"
              />
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1.5 rounded bg-[var(--brand-navy)] px-3 py-2 font-bold text-white"
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Pick / Upload Creative
              </button>
            </div>

            <input
              placeholder="Desktop Size (728x90)"
              value={form.desktopSize}
              onChange={(e) => setForm({ ...form, desktopSize: e.target.value })}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2"
            />
            <input
              placeholder="Mobile Size (320x100)"
              value={form.mobileSize}
              onChange={(e) => setForm({ ...form, mobileSize: e.target.value })}
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2"
            />
            <input
              type="datetime-local"
              value={form.startsAt}
              onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              aria-label="Campaign start date"
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2"
            />
            <input
              type="datetime-local"
              value={form.endsAt}
              onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
              aria-label="Campaign end date"
              className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2"
            />
          </div>

          <div className="flex flex-wrap gap-4 pt-1 font-bold">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isNonClickable}
                onChange={(e) => setForm({ ...form, isNonClickable: e.target.checked })}
              />
              Approved Non-Clickable Creative (No outbound link)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Activate (requires valid URL or Non-Clickable approval)
            </label>
          </div>

          {/* Live Placement Preview */}
          {form.creativeUrl && (
            <div className="rounded border border-dashed border-[var(--border-strong)] bg-[var(--bg-page)] p-3 text-center">
              <p className="mb-1 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                Creative Preview ({form.slot} · {form.desktopSize})
              </p>
              <img src={form.creativeUrl} alt={form.title || "Ad preview"} className="mx-auto max-h-24 object-contain" />
            </div>
          )}

          <button type="submit" className="rounded bg-[var(--accent-crimson)] px-5 py-2 font-bold text-white">
            {editingId ? "Update Placement" : "Create Placement"}
          </button>
        </form>

        {/* Advertiser Profile Creator */}
        <form onSubmit={createAdvertiser} className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-xs lg:col-span-4">
          <h2 className="text-sm font-extrabold">Add Advertiser ({advertisers.length})</h2>
          <input required placeholder="Business Name *" value={advForm.name} onChange={(e) => setAdvForm({ ...advForm, name: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <input placeholder="Contact Person" value={advForm.contactName} onChange={(e) => setAdvForm({ ...advForm, contactName: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <input placeholder="Phone Number" value={advForm.contactPhone} onChange={(e) => setAdvForm({ ...advForm, contactPhone: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <input placeholder="Website URL (https://...)" value={advForm.websiteUrl} onChange={(e) => setAdvForm({ ...advForm, websiteUrl: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <button type="submit" className="w-full rounded bg-[var(--brand-navy)] px-4 py-2 font-bold text-white">
            + Create Advertiser &amp; Campaign
          </button>
        </form>
      </div>

      {/* Placement Inventory Table with Thumbnails & Real Metrics */}
      <div className="overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="w-24 px-3 py-3">Creative</th>
              <th className="px-3 py-3">Placement &amp; Campaign</th>
              <th className="px-3 py-3">Slot &amp; Size</th>
              <th className="px-3 py-3">Destination Status</th>
              <th className="px-3 py-3">Impressions / Clicks / CTR</th>
              <th className="px-3 py-3 text-right">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {placements.map((p) => {
              const thumb = p.creativeMedia?.publicUrl || p.creativeUrl;
              const ctr =
                p.impressionsCount > 0
                  ? ((p.clicksCount / p.impressionsCount) * 100).toFixed(2)
                  : "0.00";
              return (
                <tr key={p.id} className="hover:bg-[var(--bg-subtle)]/30">
                  <td className="px-3 py-2.5">
                    {thumb ? (
                      <img src={thumb} alt={p.title} className="h-12 w-20 rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] object-contain p-0.5" />
                    ) : (
                      <div className="flex h-12 w-20 items-center justify-center rounded bg-[var(--bg-subtle)] text-[10px]">No Image</div>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-bold">{p.title}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{p.campaign.advertiser.name} · {p.campaign.name}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    <p className="font-mono font-semibold">{p.slot}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{p.desktopSize} / {p.mobileSize}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    {p.isNonClickable ? (
                      <span className="inline-flex items-center gap-1 font-bold text-blue-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> NON-CLICKABLE
                      </span>
                    ) : p.destinationStatus === "VALID" ? (
                      <div>
                        <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" /> VALID
                        </span>
                        <p className="max-w-[180px] truncate text-[10px] text-[var(--text-muted)]">{p.destinationUrl}</p>
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" /> {p.destinationStatus} ({p.destinationUrl})
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    {p.impressionsCount} / {p.clicksCount} ({ctr}%)
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleAd(p)}
                        className={`rounded px-2.5 py-1 font-bold ${p.isActive ? "bg-emerald-600 text-white" : "bg-[var(--bg-subtle)] text-[var(--text-muted)]"}`}
                      >
                        {p.isActive ? "Active" : "Paused"}
                      </button>
                      <button type="button" onClick={() => startEdit(p)} title="Edit" className="rounded border border-[var(--border-hairline)] p-1 hover:border-[var(--accent-crimson)]">
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button type="button" onClick={() => deleteAd(p.id)} title="Delete" className="rounded border border-[var(--border-hairline)] p-1 text-red-700 hover:bg-red-50">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
