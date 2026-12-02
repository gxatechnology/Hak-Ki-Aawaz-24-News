"use client";

import React, { useEffect, useState } from "react";

export default function SubmissionsAdminPage() {
  const [tab, setTab] = useState<"contacts" | "memberships" | "careers" | "newsletters">("contacts");
  const [data, setData] = useState<{
    contacts: Array<{ id: string; name: string; topic: string; email?: string; mobile?: string; message: string; status: string }>;
    memberships: Array<{ id: string; fullName: string; city: string; state: string; aadhaarRef: string; panRef: string; status: string }>;
    careers: Array<{ id: string; fullName: string; position: string; city: string; email: string; status: string }>;
    newsletters: Array<{ id: string; email: string; status: string; createdAt: string }>;
  }>({ contacts: [], memberships: [], careers: [], newsletters: [] });

  const load = async () => {
    const res = await fetch("/api/admin/operations?scope=submissions");
    if (res.ok) setData(await res.json());
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (type: "contact" | "membership" | "career", id: string, status: string) => {
    await fetch("/api/admin/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "submission_status", type, id, status }),
    });
    load();
  };

  const toggleNewsletterStatus = async (id: string, current: string) => {
    const next = current === "ACTIVE" ? "UNSUBSCRIBED" : "ACTIVE";
    await fetch("/api/admin/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "newsletter_status", id, status: next }),
    });
    load();
  };

  const exportNewslettersCsv = () => {
    const rows = [
      ["email", "status", "createdAt"],
      ...data.newsletters.map((n) => [n.email, n.status, n.createdAt]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hka-newsletter-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Submissions, Applications &amp; Newsletter</h1>
      <div className="flex flex-wrap gap-2">
        {(["contacts", "memberships", "careers", "newsletters"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-md px-4 py-1.5 text-xs font-bold uppercase ${
              tab === t ? "bg-[var(--accent-crimson)] text-white" : "border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            }`}
          >
            {t} ({data[t].length})
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-xs">
        {tab === "contacts" && (
          <div className="space-y-3">
            {data.contacts.length === 0 ? <p className="text-[var(--text-muted)]">No contact messages yet.</p> : data.contacts.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border-hairline)] p-3">
                <div>
                  <p className="font-bold">{c.name} · {c.topic}</p>
                  <p className="text-[var(--text-secondary)]">{c.message}</p>
                </div>
                <select value={c.status} onChange={(e) => updateStatus("contact", c.id, e.target.value)} className="rounded border border-[var(--border-hairline)] px-2 py-1 font-bold">
                  <option value="NEW">NEW</option>
                  <option value="IN_PROGRESS">IN_PROGRESS</option>
                  <option value="RESOLVED">RESOLVED</option>
                </select>
              </div>
            ))}
          </div>
        )}

        {tab === "memberships" && (
          <div className="space-y-3">
            {data.memberships.length === 0 ? <p className="text-[var(--text-muted)]">No membership applications yet.</p> : data.memberships.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border-hairline)] p-3">
                <div>
                  <p className="font-bold">{m.fullName} ({m.city}, {m.state})</p>
                  <p className="font-mono text-[var(--text-muted)]">Aadhaar: {m.aadhaarRef} · PAN: {m.panRef}</p>
                </div>
                <select value={m.status} onChange={(e) => updateStatus("membership", m.id, e.target.value)} className="rounded border border-[var(--border-hairline)] px-2 py-1 font-bold">
                  <option value="PENDING">PENDING</option>
                  <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                  <option value="APPROVED">APPROVED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
            ))}
          </div>
        )}

        {tab === "careers" && (
          <div className="space-y-3">
            {data.careers.length === 0 ? <p className="text-[var(--text-muted)]">No career applications yet.</p> : data.careers.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border-hairline)] p-3">
                <div>
                  <p className="font-bold">{c.fullName} — {c.position}</p>
                  <p className="text-[var(--text-muted)]">{c.email} · {c.city}</p>
                </div>
                <select value={c.status} onChange={(e) => updateStatus("career", c.id, e.target.value)} className="rounded border border-[var(--border-hairline)] px-2 py-1 font-bold">
                  <option value="RECEIVED">RECEIVED</option>
                  <option value="SHORTLISTED">SHORTLISTED</option>
                  <option value="HIRED">HIRED</option>
                  <option value="REJECTED">REJECTED</option>
                </select>
              </div>
            ))}
          </div>
        )}

        {tab === "newsletters" && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={exportNewslettersCsv}
                className="rounded border border-[var(--border-hairline)] px-3 py-1.5 font-bold hover:bg-[var(--bg-subtle)]"
              >
                Export CSV ({data.newsletters.length})
              </button>
            </div>
            {data.newsletters.length === 0 ? <p className="text-[var(--text-muted)]">No newsletter subscribers yet.</p> : data.newsletters.map((n) => (
              <div key={n.id} className="flex items-center justify-between rounded border border-[var(--border-hairline)] p-2.5">
                <span className="font-semibold">{n.email}</span>
                <button
                  type="button"
                  onClick={() => toggleNewsletterStatus(n.id, n.status)}
                  className={`rounded px-2.5 py-0.5 font-bold ${
                    n.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {n.status}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
