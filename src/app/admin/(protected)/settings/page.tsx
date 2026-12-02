"use client";

import React, { useEffect, useState } from "react";
import { Download, Play, Upload } from "lucide-react";

interface SocialRow {
  id: string;
  platform: string;
  label: string;
  handle?: string | null;
  channelId?: string | null;
  url: string;
  isActive: boolean;
}

export default function SettingsAuditBackupPage() {
  const [socialProfiles, setSocialProfiles] = useState<SocialRow[]>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; entityType: string; createdAt: string; actorUser?: { email: string } | null }>>([]);
  const [backupCounts, setBackupCounts] = useState<Record<string, number>>({});
  const [dryRunResult, setDryRunResult] = useState<string>("");
  const [restoring, setRestoring] = useState(false);
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [sRes, aRes, bRes] = await Promise.all([
      fetch("/api/admin/operations?scope=settings"),
      fetch("/api/admin/operations?scope=audit"),
      fetch("/api/admin/operations?scope=backup"),
    ]);
    if (sRes.ok) {
      const sd = await sRes.json();
      setSocialProfiles(sd.socialProfiles || []);
    }
    if (aRes.ok) {
      const ad = await aRes.json();
      setAuditLogs(ad.logs || []);
    }
    if (bRes.ok) {
      const bd = await bRes.json();
      setBackupCounts(bd.counts || {});
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveSocial = async (sp: SocialRow) => {
    const res = await fetch("/api/admin/operations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: "social",
        id: sp.id,
        url: sp.url,
        handle: sp.handle,
        channelId: sp.channelId,
        isActive: sp.isActive,
      }),
    });
    if (res.ok) {
      setMsg(`Saved ${sp.label} profile.`);
      load();
    }
  };

  const downloadBackup = async () => {
    const res = await fetch("/api/admin/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "backup_export" }),
    });
    if (res.ok) {
      const blob = new Blob([await res.text()], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hka-cms-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const runDryRun = async () => {
    const res = await fetch("/api/admin/operations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scope: "import_dry_run", sampleLimit: 50 }),
    });
    if (res.ok) {
      const d = await res.json();
      setDryRunResult(JSON.stringify(d.report, null, 2));
    }
  };

  const restoreBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    setMsg("");
    try {
      const parsed = JSON.parse(await file.text());
      const res = await fetch("/api/admin/operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope: "backup_restore", backup: parsed }),
      });
      const out = await res.json();
      if (res.ok) {
        setDryRunResult(JSON.stringify(out.restored, null, 2));
        setMsg("Backup restored cleanly into database.");
        load();
      } else {
        setMsg(out.error || "Backup restore failed.");
      }
    } catch {
      setMsg("Invalid JSON backup file.");
    } finally {
      setRestoring(false);
      e.target.value = "";
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold">Website Settings, Social Links, Audit Logs &amp; Backup</h1>
      {msg && <div className="rounded border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800">{msg}</div>}

      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-4 text-base font-bold">Official Social &amp; YouTube Settings (Database-Managed)</h2>
        <div className="space-y-3 text-xs">
          {socialProfiles.map((sp, idx) => (
            <div key={sp.id} className="grid grid-cols-1 gap-2 rounded border border-[var(--border-hairline)] p-3 sm:grid-cols-5">
              <span className="font-bold uppercase">{sp.label}</span>
              <input
                value={sp.url}
                onChange={(e) => setSocialProfiles((prev) => prev.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x)))}
                className="sm:col-span-2 rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1"
              />
              <input
                value={sp.channelId || sp.handle || ""}
                onChange={(e) =>
                  setSocialProfiles((prev) =>
                    prev.map((x, i) =>
                      i === idx ? (sp.platform === "youtube" ? { ...x, channelId: e.target.value } : { ...x, handle: e.target.value }) : x
                    )
                  )
                }
                placeholder="Handle / Channel ID"
                className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-2.5 py-1"
              />
              <button type="button" onClick={() => saveSocial(sp)} className="rounded bg-[var(--accent-crimson)] px-3 py-1 font-bold text-white">
                Save
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Backup &amp; Phase 01 Migration Dry-Run</h2>
            <p className="text-xs text-[var(--text-muted)]">
              DB Counts: {Object.entries(backupCounts).map(([k, v]) => `${k}: ${v}`).join(" · ")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={runDryRun} className="inline-flex items-center gap-1.5 rounded border border-[var(--border-hairline)] px-3 py-2 text-xs font-bold">
              <Play className="h-3.5 w-3.5" />
              Run Import Dry-Run
            </button>
            <button type="button" onClick={downloadBackup} className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-crimson)] px-4 py-2 text-xs font-bold text-white">
              <Download className="h-3.5 w-3.5" />
              Export JSON Backup
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2 text-xs font-bold hover:bg-[var(--bg-subtle)]">
              <Upload className="h-3.5 w-3.5" />
              {restoring ? "Restoring..." : "Restore Backup JSON"}
              <input type="file" accept="application/json" onChange={restoreBackupFile} disabled={restoring} className="sr-only" />
            </label>
          </div>
        </div>
        {dryRunResult && (
          <pre className="max-h-60 overflow-auto rounded bg-[var(--bg-page)] p-3 font-mono text-[11px]">
            {dryRunResult}
          </pre>
        )}
      </section>

      <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-3 text-base font-bold">Security &amp; Editorial Audit Logs</h2>
        <div className="max-h-72 overflow-auto space-y-2 text-xs">
          {auditLogs.map((l) => (
            <div key={l.id} className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-1.5">
              <span>
                <strong className="text-[var(--accent-crimson)]">{l.action}</strong> on {l.entityType} by {l.actorUser?.email || "system"}
              </span>
              <span className="text-[var(--text-muted)]">{new Date(l.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
