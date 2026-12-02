# Custom Admin CMS Experience Upgrade Report — Hak Ki Aawaz 24 News

**Upgrade Date:** 2026-12-01  
**CMS Entry URL:** `http://localhost:3000/admin` (authenticated via `/admin/login`)  
**Dataset Scope:** Validated on both `hka_dev` (`60`-article dev seed) and `hka_client_demo` (full `832` imported articles, `884` unique media assets, `43` categories, `28` videos, `17` ad records)

---

## 1. Admin Navigation & Mobile Responsiveness Upgrade

### Collapsible Newsroom Shell (`src/components/admin/AdminShell.tsx`)
- Replaced basic single-column navigation with a grouped, collapsible sidebar (`w-64` expanded ↔ `w-16` compact icon rail) organized cleanly by editorial workflow (**Newsroom**, **Content & Layout**, **Monetization & Media**, **Operations & System**).
- Added a sticky top bar displaying dynamic route breadcrumbs and a live `IN_REVIEW` pending article count badge.
- **Mobile Navigation Fix:** Replaced the cramped horizontal-scrolling mobile tab strip with an accessible **hamburger slide-over drawer**, eliminating mobile and tablet horizontal overflow (`adminMobileOverflow: false`, `adminTabletOverflow: false`).

---

## 2. Module-by-Module Functional & UX Enhancements

| CMS Module | Key Route / File | Upgrades Delivered | Verification Evidence |
|---|---|---|---|
| **Editorial Dashboard** | `/admin` (`src/app/admin/(protected)/page.tsx`) | Live KPI cards sourced directly from PostgreSQL (`832` published, `1,93,016` recorded views, `5` active breaking alerts, `4` active / `13` flagged ads, `884` media files, `28` videos in `hka_client_demo`), Most Read stories leaderboard, and recent `AuditLog` stream | Verified visually in `admin-dashboard.png` |
| **All News & Bulk Desk** | `/admin/articles`, `/api/admin/articles/bulk` (`ArticlesTableClient.tsx`) | Multi-facet filtering (search, category, author, date, sort order), article thumbnails, view counts, multi-select bulk actions bar (Publish/Archive/Breaking), mobile card view (`<768px`), and fixed IST date formatting (resolving React hydration `#418` mismatches) | Verified in `admin-all-news.png` |
| **Rich Article Studio** | `/admin/articles/new`, `/admin/articles/[id]` (`ArticleEditorForm.tsx`) | Sticky Save/Submit/Publish action bar, live word & character counters, drag-and-drop featured image upload, **Visual Media Picker modal** (`MediaPickerModal.tsx`), bilingual Hindi/English tabs, revision restore, Archive/Permanent Hard Delete, and live **Google SERP Search Preview** panel | Verified in `admin-create-news.png` & Playwright E2E create/publish/delete flow |
| **Real Visual Homepage Builder** | `/admin/homepage`, `/api/admin/homepage/preview` (`src/app/admin/(protected)/homepage/page.tsx`) | Eliminated manual technical category slug typing: editors select sections from **dropdown category & layout variant pickers**, configure article counts, choose pinned articles via a **searchable Pinned Article Picker modal with thumbnails**, reorder via `@dnd-kit` drag-and-drop + accessible Up/Down controls, and inspect a **realistic rendered desktop/mobile preview** (`HomepageSectionsRenderer`) powered by `/api/admin/homepage/preview` before Publishing or Restoring saved layout versions | Verified in `admin-homepage-builder.png` & Playwright E2E builder test |
| **Commercial Ad Campaign Studio** | `/admin/ads`, `/api/admin/ads` (`src/app/admin/(protected)/ads/page.tsx`) | Added full placement creation/edit controls: Visual creative picker (`MediaPickerModal`), live banner preview strip, `isNonClickable` option (`AddPlacement.isNonClickable` schema column), schedule start/end dates, impression/CTR counters, Pause/Activate/Delete toggles, and server-side guard enforcing `PLACEHOLDER_FLAGGED` (`isActive: false`) on `#`, `example.com`, or unsafe URLs (`13` legacy placeholders safely held inactive; `4` valid placements active) | Verified in `admin-advertisements.png` & Playwright API persistence check |
| **Visual Media Library** | `/admin/media`, `/api/admin/media` (`src/app/admin/(protected)/media/page.tsx`) | Search by filename/alt/caption, MIME & role filters, pagination (`page`/`limit`), Grid/List switcher, multi-file drag-and-drop uploader capturing intrinsic PNG/JPEG/WEBP/GIF dimensions (`src/lib/media/dimensions.ts`), **Lightbox Preview & Metadata Editor modal** (`PATCH`), SHA-256 duplicate badge (`isDuplicate`), reference usage counts (`usageCount`), and safe reference-protected deletion (`409` warning unless `?force=true`) | Verified in `admin-media-library.png` |

---

## 3. Clean Mobile Admin Verification

- Verified `admin-mobile.png` (`390x844`) across `/admin` and `/admin/articles`:
  - `0` horizontal scroll overflow (`adminMobileOverflow: false`, `adminTabletOverflow: false`).
  - Hamburger menu toggles full vertical slide-over drawer cleanly.
  - Touch-friendly mobile article cards replace compressed desktop tables on narrow viewports.
