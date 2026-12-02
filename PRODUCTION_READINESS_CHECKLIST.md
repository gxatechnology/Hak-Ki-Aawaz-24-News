# Production Readiness Checklist — Hak Ki Aawaz 24 News

**Last Reviewed:** 2026-12-01  
**Stage Gate:** **Phase 02 Completed & Client-Demo Ready — Phase 03 Production Migration & DNS Cutover Strictly Held Pending Explicit User Authorization**

---

## 1. Completed & Verified Before Phase 03

| Check Category | Requirement | Verified Status | Evidence Reference |
|---|---|---|---|
| **Immutable Phase 01 Archive** | Phase 01 JSON/CSV datasets, `media/`, `phase1_partial_dataset/`, and `siteone_reports/` unmodified | **Pass** | Verified intact throughout Phase 02 |
| **Full Data Import (`832` Articles)** | All `832` articles, `43` Hindi-localized categories, `884` deduplicated SHA-256 media assets (`885` manifest rows), `28` videos, `17` ads cleanly seeded into `hka_client_demo` | **Pass** | [FINAL_CMS_TEST_REPORT.md](./FINAL_CMS_TEST_REPORT.md) |
| **Legacy URL Preservation (`947/947`)** | Every legacy path in `old_url_registry.csv` returns `HTTP 200`, `308` permanent redirect (`/category/uttar-pradesh` → `/category/utter-pardesh`), valid XML/News sitemaps, RSS `2.0`, and true `HTTP 404` | **Pass** | [LEGACY_URL_VALIDATION_REPORT.md](./review/LEGACY_URL_VALIDATION_REPORT.md) & `hka_client_demo` live check (`947/947` HTTP `200`) |
| **Security & Hardening** | Zod upgraded (`0` runtime app advisories), active SVG uploads blocked, legacy SVGs sandboxed (`CSP: default-src 'none'; sandbox`), `requireAuth(PERMISSIONS.*)` RBAC on all `/api/admin/*`, `sanitizeArticleHtml()`, safe ad destination guard (`13` invalid flagged), redacted audit logs | **Pass** | [SECURITY_REMEDIATION_REPORT.md](./SECURITY_REMEDIATION_REPORT.md) |
| **Editorial UI/UX & Custom CMS** | Brand palette (`#B91620`, `#172033`, `#F5F6F8`), crisp `52px` branding, Hindi nav parity + `हिन्दी \| EN` switcher, `0` category bleed, compact mobile cards, Visual Homepage Builder + preview, Media Picker, Ad Campaign studio, Mobile Admin hamburger drawer | **Pass** | [PREMIUM_UI_UX_UPGRADE_REPORT.md](./PREMIUM_UI_UX_UPGRADE_REPORT.md), [ADMIN_EXPERIENCE_UPGRADE_REPORT.md](./ADMIN_EXPERIENCE_UPGRADE_REPORT.md) |
| **Automated Test Gate** | `npm run typecheck`, `npm run test` (`11/11`), `npm run build`, and `npm run test:e2e` (`3/3`) | **Pass** | Latest run verified cleanly (`0` failures) |
| **Client Demo Screenshots** | `18` fresh screenshots + `CLIENT_DEMO_SCREENSHOTS.zip` (`10,079,549` bytes) | **Ready** | [review/screenshots/](./review/screenshots/) |

---

## 2. Mandatory Actions Held for Phase 03 (Require Explicit Authorization)

- [ ] Provision managed production PostgreSQL (`DATABASE_URL`) and run `npx prisma migrate deploy` + authorized Phase 01 import (`src/lib/services/import-phase1.ts`).
- [ ] Configure S3 / Cloudflare R2 object storage + `MEDIA_CDN_URL` with responsive WebP/AVIF resizing and HTTP/2 Brotli CDN caching (resolves local `~2.8 MB` `image-delivery-insight` mobile payload bottleneck noted in [FINAL_PERFORMANCE_REPORT.md](./FINAL_PERFORMANCE_REPORT.md)).
- [ ] Set production secrets satisfying `validateProductionConfig()` (`AUTH_SESSION_SECRET`, HTTPS `NEXT_PUBLIC_SITE_URL`, production admin accounts via rotation — **no `ALLOW_DEV_SEED` or `DEV_SUPER_ADMIN_PASSWORD`**).
- [ ] Review & replace `13` `PLACEHOLDER_FLAGGED` legacy ad slots with verified advertiser landing URLs in `/admin/ads`.
- [ ] Verify Live TV third-party stream license/agreement (`Sansad TV`) or swap in the authorized channel broadcast feed via `/admin/videos`.
- [ ] Perform DNS / SSL cutover on `https://hakkiaawaz.in/` only after formal client approval.
