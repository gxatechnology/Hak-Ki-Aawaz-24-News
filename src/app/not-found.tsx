import React from "react";
import Link from "next/link";
import { PublicShell } from "@/components/public/PublicShell";

export default function NotFound() {
  return (
    <PublicShell>
      <div className="mx-auto my-12 max-w-xl rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-[var(--accent-crimson)]">
          404 · पृष्ठ नहीं मिला
        </p>
        <h1 className="mt-2 text-3xl font-extrabold text-[var(--text-primary)]">
          यह समाचार या पेज उपलब्ध नहीं है
        </h1>
        <p className="mt-3 text-sm text-[var(--text-secondary)]">
          संभवतः URL बदल गया है या यह खबर हटा दी गई है। आप ताज़ा खबरें देख सकते हैं या खोज सकते हैं।
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-md bg-[var(--accent-crimson)] px-5 py-2 text-sm font-semibold text-white">
            होम पेज पर जाएं
          </Link>
          <Link href="/search" className="rounded-md border border-[var(--border-hairline)] px-5 py-2 text-sm font-semibold">
            खबरें खोजें
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
