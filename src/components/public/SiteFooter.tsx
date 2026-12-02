"use client";

import React from "react";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import type { HeaderCategory, HeaderSocial } from "./SiteHeader";
import { useLanguage } from "@/components/LanguageProvider";
import { pickLocalizedName } from "@/lib/i18n/taxonomy";

interface SiteFooterProps {
  identity: {
    name: string;
    hindiName: string;
    tagline: string;
    phone: string;
    email: string;
    copyright: string;
  };
  categories: HeaderCategory[];
  socialProfiles: HeaderSocial[];
}

export function SiteFooter({
  identity,
  categories,
  socialProfiles,
}: SiteFooterProps) {
  const { locale } = useLanguage();
  const isHi = locale === "hi";

  return (
    <footer className="mt-10 border-t-4 border-[var(--accent-crimson)] bg-[var(--brand-navy)] text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand & Contact */}
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/icon.png"
                alt={identity.name}
                width={44}
                height={44}
                className="h-11 w-11 rounded border border-white/20 bg-white p-0.5 object-contain"
              />
              <div>
                <h2 className="text-base font-extrabold text-white">
                  {identity.hindiName}
                </h2>
                <p className="text-xs text-slate-300">{identity.tagline}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                <a href={`tel:${identity.phone.replace(/\s+/g, "")}`} className="py-0.5 hover:text-white hover:underline">
                  {identity.phone}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
                <a href={`mailto:${identity.email}`} className="py-0.5 hover:text-white hover:underline">
                  {identity.email}
                </a>
              </p>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              {isHi
                ? "दिल्ली NCR, हरियाणा और देश-दुनिया की निष्पक्ष व विश्वसनीय खबरें।"
                : "Trusted regional and national journalism from Delhi NCR & Haryana."}{" "}
              <Link href="/advertise" className="inline-block py-0.5 font-semibold text-red-300 hover:underline">
                {isHi ? "विज्ञापन एवं मीडिया किट →" : "Advertise With Us →"}
              </Link>
            </p>
          </div>

          {/* Column 2: Categories */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              {isHi ? "प्रमुख श्रेणियां" : "Top Categories"}
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/category/${cat.slug}`}
                    className="inline-block py-0.5 text-slate-300 hover:text-white hover:underline"
                  >
                    {pickLocalizedName(cat, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Portal & Policies */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              {isHi ? "त्वरित लिंक व नीतियां" : "Quick Links & Policies"}
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
              <li><Link href="/about" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "हमारे बारे में" : "About Us"}</Link></li>
              <li><Link href="/contact" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "संपर्क करें" : "Contact"}</Link></li>
              <li><Link href="/advertise" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "विज्ञापन दें" : "Advertise"}</Link></li>
              <li><Link href="/membership" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "सदस्यता" : "Membership"}</Link></li>
              <li><Link href="/career" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "करियर" : "Careers"}</Link></li>
              <li><Link href="/certification" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "प्रमाणपत्र" : "Certificates"}</Link></li>
              <li><Link href="/privacy" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "गोपनीयता नीति" : "Privacy Policy"}</Link></li>
              <li><Link href="/terms" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "उपयोग की शर्तें" : "Terms of Use"}</Link></li>
              <li><Link href="/ads-policy" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "विज्ञापन नीति" : "Ad Policy"}</Link></li>
              <li><Link href="/videos" className="inline-block py-0.5 text-slate-300 hover:text-white">{isHi ? "वीडियो" : "Videos"}</Link></li>
            </ul>
          </div>

          {/* Column 4: Social & Feeds */}
          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              {isHi ? "हमसे जुड़ें" : "Follow Us"}
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {socialProfiles.map((sp) => (
                <a
                  key={sp.platform}
                  href={sp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-crimson)] hover:border-[var(--accent-crimson)]"
                >
                  {sp.label}
                </a>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-300">
              <Link href="/rss.xml" className="py-1 hover:text-white hover:underline">RSS Feed</Link>
              <Link href="/sitemap.xml" className="py-1 hover:text-white hover:underline">Sitemap</Link>
              <Link href="/news-sitemap.xml" className="py-1 hover:text-white hover:underline">News Sitemap</Link>
            </div>
          </div>
        </div>

        <div className="mt-7 border-t border-white/15 pt-4 text-center text-xs text-slate-300">
          {identity.copyright}
        </div>
      </div>
    </footer>
  );
}
