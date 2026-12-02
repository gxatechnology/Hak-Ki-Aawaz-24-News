import React from "react";
import { prisma } from "@/lib/prisma";
import { PublicShell } from "@/components/public/PublicShell";
import { LiveTvCard } from "@/components/public/LiveTvCard";
import { Radio } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function LiveTvPage() {
  const streams = await prisma.liveStream.findMany({
    where: { isActive: true },
    orderBy: { priority: "desc" },
  });

  return (
    <PublicShell>
      <header className="mb-6 border-b-2 border-[var(--accent-crimson)] pb-3">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
          <Radio className="h-4 w-4 animate-pulse" aria-hidden="true" />
          <span>Live Broadcast</span>
        </div>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">लाइव टीवी · Live TV</h1>
      </header>

      {streams.length === 0 ? (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-muted)]">
          No live broadcast is currently active.
        </div>
      ) : (
        <div className="mx-auto max-w-4xl space-y-6">
          {streams.map((st) => (
            <LiveTvCard
              key={st.id}
              title={st.title}
              channelName={st.channelName}
              embedUrl={st.embedUrl}
              watchUrl={st.watchUrl}
              youtubeVideoId={st.youtubeVideoId}
              isThirdParty={st.isThirdParty}
            />
          ))}
        </div>
      )}
    </PublicShell>
  );
}
