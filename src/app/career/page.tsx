import React from "react";
import { PublicShell } from "@/components/public/PublicShell";
import { CareerForm } from "@/components/public/PublicForms";

const OPEN_POSITIONS = [
  { title: "Reporter / Correspondent", desc: "Cover local stories from Delhi NCR, Haryana and nearby districts." },
  { title: "Video Journalist & Editor", desc: "Shoot, edit and publish short news videos and reels." },
  { title: "News Anchor", desc: "Present news bulletins and live coverage on camera." },
  { title: "Content Writer (Hindi)", desc: "Write clear, accurate Hindi news and feature articles." },
  { title: "Graphic Designer", desc: "Design thumbnails, news cards, posters and social graphics." },
  { title: "Social Media Manager", desc: "Grow our reach on Facebook, Instagram, YouTube and X." },
  { title: "Ads & Partnerships", desc: "Work with local businesses on advertising and partnerships." },
  { title: "Volunteer", desc: "Help with events, outreach and community work." },
  { title: "Other / Open application", desc: "Tell us how you can contribute." },
];

export default async function CareerPage({
  searchParams,
}: {
  searchParams: Promise<{ position?: string }>;
}) {
  const sp = await searchParams;
  return (
    <PublicShell>
      <header className="mb-6 border-b-2 border-[var(--accent-crimson)] pb-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">करियर · Join Our Newsroom</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          हक की आवाज़ बनें · Be a voice for the people.
        </p>
      </header>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {OPEN_POSITIONS.map((pos) => (
          <div key={pos.title} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <h2 className="font-bold text-[var(--text-primary)]">{pos.title}</h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{pos.desc}</p>
          </div>
        ))}
      </div>

      <div className="max-w-3xl">
        <CareerForm defaultPosition={sp.position} />
      </div>
    </PublicShell>
  );
}
