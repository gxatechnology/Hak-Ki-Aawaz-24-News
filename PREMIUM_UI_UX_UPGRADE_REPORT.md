# Premium Editorial UI/UX Upgrade Report — Hak Ki Aawaz 24 News

**Upgrade Date:** 2026-12-01  
**Workspace / Preview:** `http://localhost:3000` (backed by full 832-article `hka_client_demo` PostgreSQL database)  
**Comparison Archives:** `review/screenshots_before/` (pre-upgrade baseline) vs. `review/screenshots/` (post-upgrade `18` verified screenshots packaged in `CLIENT_DEMO_SCREENSHOTS.zip`)

---

## 1. Executive Summary & Editorial Design System

The public news portal and article reading experience were upgraded into a compact, high-trust digital newsroom interface tailored for bilingual Hindi-first publishing while preserving 100% original code, CSS tokens, and the authorized **Hak Ki Aawaz 24 News** brand logo and business identity.

### Core Design Palette & Typography (`src/app/globals.css`, `src/app/layout.tsx`)
- **Primary Brand Red:** `#B91620`
- **Paper & Pure White Surfaces:** `#FFFFFF` primary content panels with `#F5F6F8` light contrast framing
- **Editorial Navy Masthead Utility Bar:** `#172033` (`--brand-navy`)
- **Typography & Contrast:** `#111827` primary headline ink paired with high-contrast muted metadata tokens (`#475467` / `#555F73`) and an independently tuned Dark Mode initialized pre-paint in `<head>` to eliminate flash across navigations.
- **Font Stack:** Self-hosted `Noto Sans Devanagari`, `Plus Jakarta Sans`, and `Noto Serif Devanagari`.

---

## 2. Before vs. After Visual Defects Resolved

| Defect Observed in Pre-Upgrade Review (`review/screenshots_before/`) | Root Cause | Implemented Upgrade (`review/screenshots/`) | Verification Result |
|---|---|---|---|
| **Small logo & weak channel identity** | Undersized masthead mark and unstructured top strip | Upgraded masthead to a crisp **52x52px** emblem beside a two-tier **Editorial Navy (`#172033`)** utility bar (live IST clock, Delhi NCR weather & `european_aqi` via 30-min Open-Meteo `/api/public/weather` route, `हिन्दी \| EN` toggle, SVG social links) + crimson Live TV CTA (`181px` total header height) | Visually verified in `homepage-desktop.png` & `homepage-tablet.png` |
| **Inconsistent English labels in Hindi nav** | Raw English category names rendered inside default Hindi navigation | Implemented `LanguageProvider` + `src/lib/i18n/taxonomy.ts` + server cookie (`hka_lang`) translating all `20` primary navigation & taxonomy labels cleanly into Hindi (`होम`, `ताज़ा खबरें`, `ब्रेकिंग`, `राजनीति`, `व्यापार`, `मनोरंजन`, `अंतरराष्ट्रीय`, `राष्ट्रीय`, `अपराध`, `खेल`, regional hubs) without fabricating article translations | Verified live: all `20` nav links in Hindi by default; live toggle verified by Playwright E2E |
| **Stretched Hero / secondary cards & empty vertical voids** | Tall left Hero column left blank space below summary; `editors_picks` vs rail layout imbalance | Tightened aspect-ratio card structure (`ArticleCard.tsx`) with compact padding, `object-top` portrait protection, `relatedBullets` inside Hero Lead card, and compact `mobileCompact` horizontal card rows on `<640px` viewports | Verified in `homepage-desktop.png` & `homepage-mobile.png` (`homeMobileOverflow: false`) |
| **Repetitive articles across homepage shelves** | Uncapped fallback queries caused stories to repeat across Crime / Sports / National sections | Enforced strict deduplication (`usedSlugs`) across homepage sections in `src/lib/services/public-data.ts` and `HomepageSectionsRenderer.tsx`, removing unrelated fallback bleeding and auto-hiding empty shelves | Verified: `0` cross-category story repetitions across sections |
| **Blank full-page images & black video boxes** | Lazy below-fold images waited for scroll during full-page captures; external `i.ytimg.com` blocks & raw YouTube iframes painted black rectangles | Stored all `28` video thumbnails locally under `media/youtube_thumbnails/` served via `/api/media/youtube_thumbnails/...` with eager homepage media loading and click-to-play `LiveTvCard` / video modal players with visible crimson Play controls | Verified: `39/39` homepage images & `28/28` video thumbnails loaded (`broken: 0`) |
| **Excessive ad banner whitespace** | Unconstrained wrapper margins around horizontal `AdBannerSlot` containers | Compacted ad wrapper spacing, applied `object-contain`, added `isNonClickable` support, and cleanly rotated the `4` validated active placements across homepage slots | Verified in `homepage-fullpage.png` |
| **Overly large mobile news cards** | Mobile cards stacked tall `16:9` thumbnails on every secondary slot | Added `mobileCompact` horizontal card layout (`88px–96px` thumbnail beside crisp 2–3 line Devanagari headline) on mobile homepage, category, and regional feeds | Verified in `homepage-mobile.png` (`390x844`, `0` overflow) |
| **Unclear third-party Live TV label** | `Sansad TV` embed displayed without third-party attribution clarity | Added explicit `isLiveConfirmed` attribution & third-party stream disclosure notice in `LiveTvCard.tsx` and `/live` | Verified live (`hasDisclaimer: true`) on `/live` |

---

## 3. Bilingual Architecture & Reader Utilities

- **`हिन्दी | EN` Language Switcher (`src/components/LanguageProvider.tsx`, `src/lib/i18n/server-locale.ts`):**
  - Persists user preference in `hka_lang` cookie so SSR renders match immediately across page reloads.
  - Translates chrome, navigation headers, regional labels, breadcrumbed category pages, and sidebar labels cleanly without inventing machine-translated article bodies.
- **Article Reading Experience (`src/app/article/[slug]/page.tsx`, `src/components/public/CopyArticleLinkButton.tsx`):**
  - Displays clean reporter metadata, publication & updated timestamps, high-priority Hero image (`fetchPriority="high"`, explicit dimensions), sanitized body HTML, copy-article-link action with toast feedback, and a right-hand **Latest News** sidebar.
- **Weather Widget Graceful Degradation (`src/app/api/public/weather/route.ts`):**
  - Queries Open-Meteo Delhi NCR temperature and `european_aqi` with `30`-minute caching and falls back gracefully (`{ ok: false }`) if upstream telemetry is unavailable—never fabricating weather numbers.
