import React from "react";
import { PublicShell } from "@/components/public/PublicShell";

const CERTIFICATES = [
  {
    src: "/certificates/aima-media-certificate.webp",
    title: "ऑल इंडिया मीडिया एसोसिएशन — सदस्यता प्रमाणपत्र",
    desc: "AIMA मीडिया (ऑल इंडिया मीडिया एसोसिएशन), एक सरकार-पंजीकृत मीडिया संस्था, द्वारा हमारी टीम को जारी सदस्यता प्रमाणपत्र।",
  },
  {
    src: "/certificates/aima-media-id-card.webp",
    title: "AIMA मीडिया — सक्रिय सदस्यता पहचान पत्र",
    desc: "AIMA मीडिया द्वारा हमारी टीम को जारी सक्रिय सदस्यता पहचान पत्र।",
  },
  {
    src: "/certificates/aisss-election-certificate.webp",
    title: "ऑल इंडिया सैनी सेवा समाज — कार्यकारी निकाय निर्वाचन प्रमाणपत्र",
    desc: "ऑल इंडिया सैनी सेवा समाज (पंजीकृत) की कार्यकारी निकाय में निर्वाचन की पुष्टि करने वाला प्रमाणपत्र।",
  },
];

export default function CertificationPage() {
  return (
    <PublicShell>
      <header className="mb-6 border-b-2 border-[var(--accent-crimson)] pb-3">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-crimson)]">
          पंजीकरण व मान्यता
        </p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
          प्रमाणपत्र व मान्यता · Certificates &amp; Accreditation
        </h1>
      </header>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {CERTIFICATES.map((cert) => (
          <article
            key={cert.src}
            className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
          >
            <div className="aspect-[4/3] w-full bg-[var(--bg-subtle)] p-2">
              <img
                src={cert.src}
                alt={cert.title}
                loading="lazy"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="p-4">
              <h2 className="text-base font-bold text-[var(--text-primary)]">{cert.title}</h2>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{cert.desc}</p>
            </div>
          </article>
        ))}
      </div>
    </PublicShell>
  );
}
