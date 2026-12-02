"use client";

import React, { useState } from "react";
import { Mail } from "lucide-react";

export function NewsletterBox() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setMsg("");
    try {
      const res = await fetch("/api/public/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formType: "newsletter", email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("err");
        setMsg(data.error || "Invalid email address");
        return;
      }
      setStatus("ok");
      setMsg(data.message || "सदस्यता सफल रही!");
      setEmail("");
    } catch {
      setStatus("err");
      setMsg("Network error. Please try again.");
    }
  };

  return (
    <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>दैनिक न्यूज़लेटर · Daily Briefing</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
            रोज़ की ताज़ा खबरें सीधे अपने ईमेल पर पाएं
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            दिल्ली NCR, हरियाणा और देश की प्रमुख खबरों का संक्षिप्त दैनिक अपडेट।
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="अपना ईमेल दर्ज करें..."
            className="flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-crimson)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="rounded-md bg-[var(--accent-crimson)] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60"
          >
            {status === "loading" ? "भेजा जा रहा है..." : "सब्सक्राइब करें"}
          </button>
        </form>
      </div>
      {msg && (
        <p
          role="status"
          className={`mt-2 text-xs font-medium ${
            status === "ok" ? "text-emerald-600" : "text-[var(--accent-crimson)]"
          }`}
        >
          {msg}
        </p>
      )}
    </section>
  );
}
