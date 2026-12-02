"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto my-20 max-w-lg rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-[var(--accent-crimson)]">
        Server Error
      </p>
      <h1 className="mt-2 text-2xl font-extrabold">कुछ तकनीकी त्रुटि हुई है</h1>
      <p className="mt-2 text-sm text-[var(--text-secondary)]">
        We encountered an unexpected error while loading this page.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-[var(--accent-crimson)] px-5 py-2 text-sm font-semibold text-white"
        >
          पुनः प्रयास करें
        </button>
        <Link href="/" className="rounded-md border border-[var(--border-hairline)] px-5 py-2 text-sm font-semibold">
          होम पेज
        </Link>
      </div>
    </div>
  );
}
