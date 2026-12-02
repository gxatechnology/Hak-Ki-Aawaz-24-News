import React from "react";
import Link from "next/link";
import { PublicShell } from "@/components/public/PublicShell";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdvertisePage() {
  const page = await prisma.staticPage.findUnique({ where: { slug: "advertise" } });
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-10">
        <h1 className="text-2xl font-extrabold sm:text-3xl">हमारे साथ विज्ञापन दें · Advertise With Us</h1>
        {page?.bodyHtml && (
          <div className="article-prose mt-6" dangerouslySetInnerHTML={{ __html: page.bodyHtml }} />
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/contact" className="rounded-md bg-[var(--accent-crimson)] px-5 py-2.5 text-sm font-semibold text-white">
            विज्ञापन पूछताछ भेजें →
          </Link>
          <Link href="/ads-policy" className="rounded-md border border-[var(--border-hairline)] px-5 py-2.5 text-sm font-semibold">
            विज्ञापन नीति पढ़ें
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
