# Final CMS Functional & Full-Stack Test Report — Hak Ki Aawaz 24 News

**Test Date:** 2026-12-01  
**Preview Target:** `http://localhost:3000` (`hka_client_demo` PostgreSQL `18.1` database on `127.0.0.1:5433`)  
**Scope:** TypeScript static validation, Vitest unit/security suite, Next.js `16.4.6` production build, full Chromium Playwright E2E suite, `832`-article database verification, and `947`-URL live HTTP routing check

---

## 1. Automated Verification Results (Latest Post-Edit Run)

| Verification Command | Scope Covered | Observed Result |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | Strict TypeScript across `src/`, `tests/`, scripts, and Prisma client types | **Passed (`0` errors)** |
| `npm run test` (`vitest run`) | `tests/unit/workflow.test.ts` (`2` tests) + `tests/unit/security.test.ts` (`9` tests: XSS `sanitizeArticleHtml`, upload magic-byte MIME validation, PII redaction, production env-guard rules, ad URL validation) | **Passed (`2` files, `11 / 11` tests)** |
| `npm run build` (`next build`) | Next.js `16.4.6` Turbopack production bundle & `26/26` static/dynamic App Router route generation | **Passed (`0` errors)** |
| `npm run test:e2e` (`playwright test`) | Real Chrome Chromium suite across public portal, `हिन्दी \| EN` toggle, legacy redirects/sitemaps/`404`, CMS login, Hindi article publish/verify/hard-delete cleanup, Visual Homepage Builder preview, Breaking News, Media Library, Ads, Settings, Mobile Admin Hamburger Drawer (`390x844`), backup export API (`schemaVersion: "2.0.0"`), logout, and `REPORTER` RBAC `403` enforcement | **Passed (`3 / 3` specs in `20.7s`)** |

---

## 2. Database & Legacy Migration Verification (`hka_client_demo` vs `hka_dev`)

| Metric | `hka_client_demo` (Active Demo Preview DB) | `hka_dev` (Baseline Dev DB — Preserved) | Phase 01 Baseline |
|---|---|---|---|
| **Published Articles** | **`832`** | `60` | `832` |
| **Categories** | **`43`** (Hindi `hindiName` populated) | `43` | `43` |
| **Media Assets** | **`884` unique SHA-256 records** (covers all `885` manifest rows; `media/favicon.ico` deduplicated) | Subset | `885` manifest rows |
| **Video Entries** | **`28`** (all serving local `/api/media/youtube_thumbnails/...`) | `28` | `28` |
| **Banner Ad Placements** | **`17`** (`4` active `VALID`, `13` disabled `PLACEHOLDER_FLAGGED`) | `17` (`4` active, `13` disabled) | `17` |
| **Breaking Alerts & Live TV** | **`5` breaking** / **`1` Live TV (`Sansad TV`)** | Active | — |
| **Live Legacy URL Registry (`old_url_registry.csv`)** | **`947 / 947` URLs verified `HTTP 200 OK` (`errors: []`)** against live `http://127.0.0.1:3000` | Tested earlier | `947` URLs |

---

## 3. Live DOM, Console & Screenshot Verification

- **18 Verified Responsive Screenshots (`review/screenshots/*.png`, packaged in `CLIENT_DEMO_SCREENSHOTS.zip`, `10,079,549` bytes):**
  - Desktop (`1440x900`), Tablet (`768x1024`), and Mobile (`390x844`) across homepage, article detail, category, videos, live TV, dashboard, all-articles desk, article studio, visual homepage builder, breaking news, advertisements, media library, and settings.
- **Zero Overflow & Zero Broken Media:**
  - `homeTabletOverflow: false`, `homeMobileOverflow: false`, `adminTabletOverflow: false`, `adminMobileOverflow: false`.
  - `39 / 39` homepage images loaded (`brokenImages: 0`); `28 / 28` `/videos` thumbnails loaded locally (`broken: 0`); `0` console errors across audited live public views.
