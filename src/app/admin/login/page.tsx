"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--bg-page)] px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <img
            src="/icon.png"
            alt="Hak Ki Aawaz 24 News"
            width={44}
            height={44}
            className="h-11 w-11 rounded-lg border border-[var(--border-hairline)] bg-white p-0.5 object-contain"
          />
          <div>
            <h1 className="text-lg font-extrabold text-[var(--text-primary)]">
              Newsroom CMS Portal
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Hak Ki Aawaz 24 News · Editorial &amp; Operations
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Email Address
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@hakkiaawaz.in"
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-crimson)] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-page)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-crimson)] focus:outline-none"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[var(--accent-crimson)] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[var(--accent-crimson-hover)] disabled:opacity-60"
          >
            <Lock className="h-4 w-4" aria-hidden="true" />
            <span>{loading ? "Authenticating..." : "Sign In to CMS"}</span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-[var(--border-hairline)] pt-4 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            RBAC &amp; Audit Protected
          </span>
          <Link href="/" className="font-semibold text-[var(--accent-crimson)] hover:underline">
            ← Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
