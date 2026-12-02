"use client";

import React, { useEffect, useState } from "react";
import { RefreshCw, Video as VideoIcon, Radio } from "lucide-react";

interface VideoItem {
  id: string;
  youtubeVideoId: string;
  title: string;
  formatType: string;
  isOfficialChannelVideo: boolean;
  isFeatured: boolean;
  isActive: boolean;
}

interface LiveStreamItem {
  id: string;
  title: string;
  channelName: string;
  embedUrl: string;
  isThirdParty: boolean;
  isActive: boolean;
}

export default function VideosAndLiveAdminPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [streams, setStreams] = useState<LiveStreamItem[]>([]);
  const [youtubeUrlOrId, setYoutubeUrlOrId] = useState("");
  const [title, setTitle] = useState("");
  const [formatType, setFormatType] = useState("VIDEO_REPORT");
  const [liveForm, setLiveForm] = useState({ title: "", channelName: "", youtubeUrlOrId: "", isThirdParty: true });
  const [msg, setMsg] = useState("");

  const load = async () => {
    const [vRes, lRes] = await Promise.all([fetch("/api/admin/videos"), fetch("/api/admin/livetv")]);
    if (vRes.ok) {
      const vd = await vRes.json();
      setVideos(vd.videos || []);
    }
    if (lRes.ok) {
      const ld = await lRes.json();
      setStreams(ld.streams || []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const addVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ youtubeUrlOrId, title, formatType, isOfficialChannelVideo: true }),
    });
    const d = await res.json();
    if (res.ok) {
      setYoutubeUrlOrId("");
      setTitle("");
      setMsg("Video saved.");
      load();
    } else {
      setMsg(d.error || "Failed to add video");
    }
  };

  const syncYoutube = async () => {
    const res = await fetch("/api/admin/videos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "sync_youtube" }),
    });
    const d = await res.json();
    setMsg(d.sync?.message || "Sync executed");
    load();
  };

  const addLive = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/livetv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(liveForm),
    });
    if (res.ok) {
      setLiveForm({ title: "", channelName: "", youtubeUrlOrId: "", isThirdParty: true });
      setMsg("Live stream added.");
      load();
    }
  };

  const toggleVideoField = async (id: string, field: "isActive" | "isFeatured", val: boolean) => {
    const res = await fetch("/api/admin/videos", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, [field]: !val }),
    });
    if (res.ok) load();
  };

  const deleteVideo = async (id: string) => {
    const res = await fetch(`/api/admin/videos?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setMsg("Video removed.");
      load();
    }
  };

  const toggleLiveActive = async (id: string, current: boolean) => {
    const res = await fetch("/api/admin/livetv", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !current }),
    });
    if (res.ok) load();
  };

  const deleteLive = async (id: string) => {
    const res = await fetch(`/api/admin/livetv?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      setMsg("Live stream removed.");
      load();
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <VideoIcon className="h-6 w-6 text-[var(--accent-crimson)]" />
          <div>
            <h1 className="text-2xl font-extrabold">YouTube Videos &amp; Live TV Manager</h1>
            <p className="text-xs text-[var(--text-muted)]">Official Channel: @hakkiaawaz24news (UCEgs_hR5x1HDKFQwrHwQCEw)</p>
          </div>
        </div>
        <button type="button" onClick={syncYoutube} className="inline-flex items-center gap-1.5 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold">
          <RefreshCw className="h-3.5 w-3.5" />
          Sync Official YouTube Channel
        </button>
      </div>

      {msg && <div className="rounded border border-blue-300 bg-blue-50 px-4 py-2 text-xs font-bold text-blue-900">{msg}</div>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form onSubmit={addVideo} className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-xs">
          <h2 className="text-base font-bold">Add Official YouTube Video</h2>
          <input required placeholder="YouTube Watch URL or 11-char ID *" value={youtubeUrlOrId} onChange={(e) => setYoutubeUrlOrId(e.target.value)} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <input required placeholder="Video Headline *" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <select value={formatType} onChange={(e) => setFormatType(e.target.value)} className="rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2">
            <option value="VIDEO_REPORT">VIDEO_REPORT</option>
            <option value="SHORT">SHORT</option>
          </select>
          <button type="submit" className="ml-2 rounded bg-[var(--accent-crimson)] px-4 py-2 font-bold text-white">Save Video</button>
        </form>

        <form onSubmit={addLive} className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-xs">
          <h2 className="flex items-center gap-1.5 text-base font-bold">
            <Radio className="h-4 w-4 text-[var(--accent-crimson)]" />
            Live TV Stream Configuration
          </h2>
          <input required placeholder="Stream Title *" value={liveForm.title} onChange={(e) => setLiveForm({ ...liveForm, title: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <input required placeholder="Source Channel Name (e.g. Sansad TV) *" value={liveForm.channelName} onChange={(e) => setLiveForm({ ...liveForm, channelName: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <input required placeholder="YouTube Live URL or ID *" value={liveForm.youtubeUrlOrId} onChange={(e) => setLiveForm({ ...liveForm, youtubeUrlOrId: e.target.value })} className="w-full rounded border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3 py-2" />
          <label className="flex items-center gap-2 font-bold">
            <input type="checkbox" checked={liveForm.isThirdParty} onChange={(e) => setLiveForm({ ...liveForm, isThirdParty: e.target.checked })} />
            Mark as Third-Party Broadcast (non-official)
          </label>
          <button type="submit" className="rounded bg-[var(--accent-crimson)] px-4 py-2 font-bold text-white">Add Live Stream</button>
        </form>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-3 text-base font-bold">Live Streams ({streams.length})</h2>
        <div className="space-y-2 text-xs">
          {streams.map((s) => (
            <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-hairline)] p-3">
              <div>
                <p className="font-bold">{s.title} ({s.channelName})</p>
                <p className="text-[var(--text-muted)]">{s.isThirdParty ? "Third-party embed" : "Official"} · {s.embedUrl}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleLiveActive(s.id, s.isActive)}
                  className={`rounded px-2.5 py-1 font-bold ${s.isActive ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}
                >
                  {s.isActive ? "Active" : "Inactive"}
                </button>
                <button type="button" onClick={() => deleteLive(s.id)} className="rounded border border-red-300 px-2 py-1 font-bold text-red-700 hover:bg-red-50">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <h2 className="mb-3 text-base font-bold">Cataloged Videos ({videos.length})</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          {videos.map((v) => (
            <div key={v.id} className="flex flex-col justify-between gap-2 rounded border border-[var(--border-hairline)] p-3">
              <div>
                <p className="font-bold">{v.title}</p>
                <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">{v.youtubeVideoId} · {v.formatType}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => toggleVideoField(v.id, "isActive", v.isActive)}
                  className={`rounded px-2 py-0.5 font-bold ${v.isActive ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-700"}`}
                >
                  {v.isActive ? "Active" : "Hidden"}
                </button>
                <button
                  type="button"
                  onClick={() => toggleVideoField(v.id, "isFeatured", v.isFeatured)}
                  className={`rounded px-2 py-0.5 font-bold ${v.isFeatured ? "bg-amber-100 text-amber-800" : "border border-[var(--border-hairline)]"}`}
                >
                  {v.isFeatured ? "Featured" : "Feature"}
                </button>
                <button type="button" onClick={() => deleteVideo(v.id)} className="ml-auto font-bold text-red-700 hover:underline">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
