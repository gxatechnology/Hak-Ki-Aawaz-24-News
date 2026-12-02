"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  MapPin,
  Menu,
  Moon,
  Radio,
  Search,
  Sun,
  X,
  ChevronDown,
  Tv,
  UserPlus,
  Languages,
  CloudSun,
} from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { pickLocalizedName } from "@/lib/i18n/taxonomy";

export interface HeaderCategory {
  id: string;
  slug: string;
  name: string;
  hindiName?: string | null;
}

export interface HeaderRegion {
  id: string;
  slug: string;
  name: string;
  hindiName?: string | null;
  type: string;
}

export interface HeaderSocial {
  platform: string;
  label: string;
  url: string;
}

interface SiteHeaderProps {
  identity: {
    name: string;
    hindiName: string;
    tagline: string;
    phone: string;
    email: string;
  };
  categories: HeaderCategory[];
  regions: HeaderRegion[];
  socialProfiles: HeaderSocial[];
}

const CITY_OR_STATE_REDUNDANT = new Set(["gurugram", "rohtak", "panchkula", "placement"]);

function SocialIcon({ platform }: { platform: string }) {
  switch (platform.toLowerCase()) {
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.6 15.6V8.4L15.8 12l-6.2 3.6Z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.6v3h2.7v8h3.2Z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2Zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9Zm9.8 1.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" className="h-3 w-3 fill-current" aria-hidden="true">
          <path d="M18.9 2H22l-6.8 7.8L23 22h-6.2l-4.9-6.4L6.3 22H3.2l7.3-8.4L1 2h6.3l4.4 5.8L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.2 14.1c-.2.6-1.2 1.1-1.7 1.2-.5.1-1 .1-1.6-.1a14 14 0 0 1-5.8-5.1c-.5-.7-.9-1.6-.9-2.5 0-.8.4-1.3.7-1.6.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.8c.1.2.1.4 0 .6l-.4.6-.3.4c-.1.1-.2.3-.1.5.5.8 1.2 1.5 2 2 .2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.7.8c.2.1.4.2.5.4.1.2.1.8-.1 1.4Z" />
        </svg>
      );
  }
}

export function SiteHeader({
  identity,
  categories,
  regions,
  socialProfiles,
}: SiteHeaderProps) {
  const { theme, toggleTheme } = useTheme();
  const { locale, setLocale } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [regionsOpen, setRegionsOpen] = useState(false);
  const [searchOpenMobile, setSearchOpenMobile] = useState(false);
  const [istClock, setIstClock] = useState<string>("");
  const [weather, setWeather] = useState<{
    ok: boolean;
    city: string;
    tempC?: number;
    aqi?: number;
    conditionHi?: string;
    conditionEn?: string;
  } | null>(null);

  const isHi = locale === "hi";

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const dateStr = new Intl.DateTimeFormat(isHi ? "hi-IN" : "en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }).format(now);
      const timeStr = new Intl.DateTimeFormat("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
      }).format(now);
      setIstClock(`${dateStr} · ${timeStr} IST`);
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, [isHi]);

  useEffect(() => {
    fetch("/api/public/weather")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) setWeather(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    setMobileMenuOpen(false);
    setSearchOpenMobile(false);
  };

  const stateRegions = regions.filter((r) => r.type === "STATE" || r.type === "REGION");
  const cityRegions = regions.filter((r) => r.type === "CITY");
  const navCategories = categories.filter((c) => !CITY_OR_STATE_REDUNDANT.has(c.slug));

  return (
    <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {/* 1. Editorial Navy Utility Bar */}
      <div className="bg-[var(--brand-navy)] text-xs text-slate-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-1.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="truncate font-medium text-slate-100" suppressHydrationWarning>
              {istClock || "Delhi NCR · IST"}
            </span>
            {weather?.ok && typeof weather.tempC === "number" && (
              <>
                <span className="hidden text-slate-500 sm:inline">|</span>
                <span className="hidden items-center gap-1 text-[11px] font-medium text-amber-200 md:inline-flex">
                  <CloudSun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {weather.city}: {weather.tempC}°C
                    {typeof weather.aqi === "number" ? ` · AQI ${weather.aqi}` : ""}
                  </span>
                </span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 lg:flex">
              {socialProfiles.map((sp) => (
                <a
                  key={sp.platform}
                  href={sp.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={sp.label}
                  title={sp.label}
                  className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-300 transition hover:bg-white/10 hover:text-white"
                >
                  <SocialIcon platform={sp.platform} />
                </a>
              ))}
            </div>

            <Link href="/career" className="hidden text-[11px] font-medium text-slate-200 hover:text-white md:inline">
              {isHi ? "करियर" : "Careers"}
            </Link>
            <Link href="/advertise" className="hidden text-[11px] font-medium text-slate-200 hover:text-white md:inline">
              {isHi ? "विज्ञापन दें" : "Advertise"}
            </Link>

            <button
              type="button"
              onClick={() => setLocale(isHi ? "en" : "hi")}
              aria-label={isHi ? "Switch navigation language to English" : "भाषा हिंदी में बदलें"}
              className="inline-flex items-center gap-1 rounded border border-white/25 bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white transition hover:bg-white/20"
            >
              <Languages className="h-3 w-3" aria-hidden="true" />
              <span>{isHi ? "हिन्दी | EN" : "EN | हिन्दी"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex items-center gap-1 rounded border border-white/25 bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white transition hover:bg-white/20"
            >
              {theme === "dark" ? (
                <>
                  <Sun className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">{isHi ? "लाइट" : "Light"}</span>
                </>
              ) : (
                <>
                  <Moon className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">{isHi ? "डार्क" : "Dark"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Prominent Newsroom Brand Masthead */}
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:py-3">
        <Link href="/" className="flex min-w-0 items-center gap-3">
          <img
            src="/icon.png"
            alt={identity.name}
            width={52}
            height={52}
            className="h-11 w-11 shrink-0 rounded-md border border-[var(--border-strong)] bg-white p-0.5 object-contain shadow-xs sm:h-13 sm:w-13"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="truncate text-xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-2xl">
                {identity.hindiName}
              </span>
              <span className="hidden rounded bg-[var(--accent-crimson)] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white lg:inline-block">
                {identity.name}
              </span>
            </div>
            <p className="hidden text-xs font-semibold text-[var(--text-secondary)] sm:block">
              {identity.tagline} ·{" "}
              <span className="font-normal text-[var(--text-muted)]">
                {isHi ? "दिल्ली NCR, हरियाणा व राष्ट्रीय समाचार नेटवर्क" : "Delhi NCR, Haryana & National News Network"}
              </span>
            </p>
          </div>
        </Link>

        {/* Search + Newsroom Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <form onSubmit={handleSearch} className="hidden items-center md:flex">
            <label htmlFor="header-search" className="sr-only">
              Search news articles
            </label>
            <input
              id="header-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isHi ? "खबरें खोजें..." : "Search news..."}
              className="w-48 rounded-l border border-r-0 border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-crimson)] focus:outline-none lg:w-60"
            />
            <button
              type="submit"
              aria-label="Search"
              className="rounded-r border border-[var(--accent-crimson)] bg-[var(--accent-crimson)] px-3 py-1.5 text-white transition hover:bg-[var(--accent-crimson-hover)]"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          </form>

          <button
            type="button"
            onClick={() => setSearchOpenMobile((v) => !v)}
            aria-label={isHi ? "खोजें" : "Search"}
            className="rounded border border-[var(--border-hairline)] p-2 text-[var(--text-primary)] md:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          <Link
            href="/live"
            className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-crimson)] px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-[var(--accent-crimson-hover)]"
          >
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{isHi ? "लाइव टीवी" : "Live TV"}</span>
          </Link>

          <Link
            href="/videos"
            className="hidden items-center gap-1 rounded border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)] transition hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)] sm:inline-flex"
          >
            <Tv className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHi ? "वीडियो" : "Videos"}</span>
          </Link>

          <Link
            href="/membership"
            className="hidden items-center gap-1 rounded border border-[var(--brand-navy)] bg-[var(--brand-navy)] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90 lg:inline-flex"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHi ? "सदस्य बनें" : "Join"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            className="rounded border border-[var(--border-strong)] p-2 text-[var(--text-primary)] lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Mobile Expandable Search */}
      {searchOpenMobile && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 md:hidden">
          <form onSubmit={handleSearch} className="flex">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isHi ? "खबरें खोजें..." : "Search news..."}
              className="w-full rounded-l border border-r-0 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs"
            />
            <button type="submit" className="rounded-r bg-[var(--accent-crimson)] px-3 py-1.5 text-xs font-bold text-white">
              {isHi ? "खोजें" : "Go"}
            </button>
          </form>
        </div>
      )}

      {/* 3. Desktop Main Navigation Bar */}
      <nav aria-label="Main Categories" className="hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:block">
        <div className="mx-auto flex max-w-7xl items-center gap-1 px-4">
          <Link
            href="/"
            className={`shrink-0 border-b-2 px-3 py-2 text-xs font-bold transition ${
              pathname === "/"
                ? "border-[var(--accent-crimson)] text-[var(--accent-crimson)]"
                : "border-transparent text-[var(--text-primary)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)]"
            }`}
          >
            {isHi ? "होम" : "Home"}
          </Link>
          <Link
            href="/latest"
            className={`shrink-0 border-b-2 px-3 py-2 text-xs font-bold transition ${
              pathname === "/latest"
                ? "border-[var(--accent-crimson)] text-[var(--accent-crimson)]"
                : "border-transparent text-[var(--text-primary)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)]"
            }`}
          >
            {isHi ? "ताज़ा खबरें" : "Latest"}
          </Link>
          <Link
            href="/breaking"
            className={`shrink-0 border-b-2 px-3 py-2 text-xs font-bold transition ${
              pathname === "/breaking"
                ? "border-[var(--accent-crimson)] text-[var(--accent-crimson)]"
                : "border-transparent text-[var(--accent-crimson)] hover:border-[var(--accent-crimson)]"
            }`}
          >
            {isHi ? "ब्रेकिंग" : "Breaking"}
          </Link>

          {/* States / Cities Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setRegionsOpen(true)}
            onMouseLeave={() => setRegionsOpen(false)}
          >
            <button
              type="button"
              onClick={() => setRegionsOpen((v) => !v)}
              aria-expanded={regionsOpen}
              className="inline-flex items-center gap-1 border-b-2 border-transparent px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:text-[var(--accent-crimson)]"
            >
              <MapPin className="h-3.5 w-3.5 text-[var(--accent-crimson)]" aria-hidden="true" />
              <span>{isHi ? "राज्य / शहर" : "States & Cities"}</span>
              <ChevronDown className="h-3 w-3" aria-hidden="true" />
            </button>

            {regionsOpen && (
              <div className="absolute left-0 top-full z-40 w-[340px] rounded-b-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-lg">
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  {isHi ? "प्रमुख शहर · Major Cities" : "Major Cities"}
                </p>
                <div className="mb-3 flex flex-wrap gap-1.5">
                  {cityRegions.map((c) => (
                    <Link
                      key={c.id}
                      href={`/city/${c.slug}`}
                      onClick={() => setRegionsOpen(false)}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)]"
                    >
                      {pickLocalizedName(c, locale)}
                    </Link>
                  ))}
                </div>
                <p className="mb-2 text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  {isHi ? "राज्य व क्षेत्र · States & Regions" : "States & Regions"}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {stateRegions.map((s) => (
                    <Link
                      key={s.id}
                      href={`/state/${s.slug}`}
                      onClick={() => setRegionsOpen(false)}
                      className="rounded px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-crimson)]"
                    >
                      {pickLocalizedName(s, locale)}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="no-scrollbar flex flex-1 items-center gap-0.5 overflow-x-auto">
            {navCategories.map((cat) => {
              const catHref = `/category/${cat.slug}`;
              const active = pathname === catHref;
              return (
                <Link
                  key={cat.id}
                  href={catHref}
                  className={`shrink-0 border-b-2 px-2.5 py-2 text-xs font-bold transition ${
                    active
                      ? "border-[var(--accent-crimson)] text-[var(--accent-crimson)]"
                      : "border-transparent text-[var(--text-secondary)] hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)]"
                  }`}
                >
                  {pickLocalizedName(cat, locale)}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Regional City Quick Strip */}
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-page)]">
          <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-2.5 overflow-x-auto px-4 py-1 text-[11px]">
            <span className="shrink-0 font-extrabold text-[var(--accent-crimson)]">
              {isHi ? "प्रमुख शहर:" : "Cities:"}
            </span>
            {cityRegions.map((city) => (
              <Link
                key={city.id}
                href={`/city/${city.slug}`}
                className="shrink-0 rounded border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent-crimson)] hover:text-[var(--accent-crimson)]"
              >
                {pickLocalizedName(city, locale)}
              </Link>
            ))}
            <span className="shrink-0 text-[var(--border-strong)]">|</span>
            {stateRegions.slice(0, 6).map((st) => (
              <Link
                key={st.id}
                href={`/state/${st.slug}`}
                className="shrink-0 px-1 py-0.5 font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-crimson)]"
              >
                {pickLocalizedName(st, locale)}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* Accessible Slide-Over Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Mobile Navigation">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--brand-navy)] px-4 py-3 text-white">
              <div className="flex items-center gap-2">
                <img src="/icon.png" alt={identity.name} width={32} height={32} className="h-8 w-8 rounded bg-white p-0.5 object-contain" />
                <span className="text-sm font-extrabold">{identity.hindiName}</span>
              </div>
              <button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close navigation menu" className="rounded p-1 hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              <form onSubmit={handleSearch} className="flex">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isHi ? "खबरें खोजें..." : "Search news..."}
                  className="w-full rounded-l border border-r-0 border-[var(--border-strong)] bg-[var(--bg-page)] px-3 py-2 text-xs"
                />
                <button type="submit" className="rounded-r bg-[var(--accent-crimson)] px-3 py-2 text-xs font-bold text-white">
                  {isHi ? "खोजें" : "Go"}
                </button>
              </form>

              <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                <Link href="/" onClick={() => setMobileMenuOpen(false)} className="rounded border border-[var(--border-hairline)] px-3 py-2">
                  {isHi ? "होम" : "Home"}
                </Link>
                <Link href="/latest" onClick={() => setMobileMenuOpen(false)} className="rounded border border-[var(--border-hairline)] px-3 py-2">
                  {isHi ? "ताज़ा खबरें" : "Latest"}
                </Link>
                <Link href="/breaking" onClick={() => setMobileMenuOpen(false)} className="rounded border border-[var(--border-hairline)] px-3 py-2 text-[var(--accent-crimson)]">
                  {isHi ? "ब्रेकिंग न्यूज़" : "Breaking News"}
                </Link>
                <Link href="/videos" onClick={() => setMobileMenuOpen(false)} className="rounded border border-[var(--border-hairline)] px-3 py-2">
                  {isHi ? "वीडियो समाचार" : "Videos"}
                </Link>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  {isHi ? "श्रेणियां" : "Categories"}
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {navCategories.map((c) => (
                    <Link
                      key={c.id}
                      href={`/category/${c.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                    >
                      {pickLocalizedName(c, locale)}
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)]">
                  {isHi ? "राज्य और प्रमुख शहर" : "States & Cities"}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {regions.map((r) => (
                    <Link
                      key={r.id}
                      href={`/${r.type === "CITY" ? "city" : "state"}/${r.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-semibold"
                    >
                      {pickLocalizedName(r, locale)}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-3 grid grid-cols-2 gap-2 text-xs font-bold">
                <Link href="/membership" onClick={() => setMobileMenuOpen(false)} className="rounded bg-[var(--accent-crimson)] px-3 py-2 text-center text-white">
                  {isHi ? "सदस्य बनें" : "Join"}
                </Link>
                <Link href="/live" onClick={() => setMobileMenuOpen(false)} className="rounded bg-[var(--brand-navy)] px-3 py-2 text-center text-white">
                  {isHi ? "लाइव टीवी" : "Live TV"}
                </Link>
                <Link href="/advertise" onClick={() => setMobileMenuOpen(false)} className="rounded border border-[var(--border-hairline)] px-3 py-2 text-center">
                  {isHi ? "विज्ञापन दें" : "Advertise"}
                </Link>
                <Link href="/contact" onClick={() => setMobileMenuOpen(false)} className="rounded border border-[var(--border-hairline)] px-3 py-2 text-center">
                  {isHi ? "संपर्क करें" : "Contact"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
