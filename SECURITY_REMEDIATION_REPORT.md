# Security Remediation & Hardening Report — Hak Ki Aawaz 24 News

**Audit Date:** 2026-12-01  
**Baseline Comparison:** Pre-upgrade `review/SECURITY_REVIEW.md` vs. Post-upgrade verification (`npm audit`, Vitest `security.test.ts`, Playwright RBAC/Auth E2E, and API security hardening)

---

## 1. Dependency Vulnerability Remediation (`npm audit`)

| Package / Dependency Chain | Pre-Upgrade Status (`review/SECURITY_REVIEW.md`) | Remediation Applied | Post-Upgrade Verification (`npm audit --json`) |
|---|---|---|---|
| **`zod` (`^4.6.7`, direct runtime dependency)** | High advisory (`GHSA-mrhx-c7xc-m3w5`) | Upgraded `zod` to `^4.6.7` (`npm install zod@latest`) and updated `z.record(z.string(), z.unknown())` in `src/app/api/admin/operations/route.ts` | **Remediated (`0` runtime advisories in `zod` or `@prisma/client` / `next` / app runtime packages)** |
| **`prisma` (`6.19.3` dev CLI) → `@prisma/config` → `deepmerge-ts`, `effect`** | `4` High transitive advisories | Verified `prisma` (`6.19.3`) sits strictly in `devDependencies` (never bundled in Next.js runtime code, whereas runtime `dependencies` uses `@prisma/client`). Upgrade requires major Prisma `7.10.1` migration | `4` `prisma` dev-CLI High (`GHSA-ggr8-5vv4-36mx`, `GHSA-7589-6fvf-x4pw`), **`0` Critical / `0` Moderate / `0` Low / `0` runtime app advisories** |

---

## 2. Media & SVG Upload Hardening

1. **Blocked Active SVG Uploads (`src/lib/storage/index.ts`):**
   - Removed active `image/svg+xml` acceptance from `ALLOWED_MEDIA_MIMES` so editors cannot upload arbitrary XML/script-bearing SVGs through the CMS uploader.
2. **Sandboxed Legacy SVG Delivery (`src/app/api/media/[...key]/route.ts`):**
   - Any pre-existing legacy SVG served from local media storage carries `Content-Security-Policy: default-src 'none'; sandbox` alongside `X-Content-Type-Options: nosniff`.
3. **Magic-Byte Upload Verification (`validateUploadBuffer` in `src/lib/storage/index.ts`):**
   - Continues to reject disguised binaries (`application/x-msdownload`) and mismatched file headers before disk/storage persistence (`tests/unit/security.test.ts`).

---

## 3. Authentication, RBAC, XSS & Ad Safety Controls Verified

- **Route & Permission Enforcement (`requireAuth(PERMISSIONS.*)`):**
  - Every `/api/admin/*` route enforces session JWT verification (`jose` HS256 + DB `Session` revocation check) and 6-role RBAC permissions.
  - Confirmed unauthenticated `/admin` redirects (`HTTP 307` → `/admin/login`), unauthenticated admin APIs return `HTTP 401`, and low-privilege `REPORTER` tokens receive `HTTP 403` on `/api/admin/users` (verified in Playwright E2E).
- **Server HTML Sanitization (`sanitizeArticleHtml()`):**
  - Strips `<script>`, inline event handlers, `javascript:` URIs, and untrusted `<iframe>` tags server-side before saving articles or restoring backups (`tests/unit/security.test.ts`).
- **Advertisement Destination Safety (`validateDestinationUrl`):**
  - Automatically flags `#`, `example.com`, and unsafe URL schemes as `PLACEHOLDER_FLAGGED` and forces `isActive: false`. All `13` invalid Phase 01 placements remain safely disabled (`4` valid `8V Digital` banners active).
- **Database & Phase 01 Isolation:**
  - Zero production/external Supabase connections exist in runtime configuration; `hka_dev` (`60` sample articles) and `hka_client_demo` (`832` imported articles) run strictly on local PostgreSQL `18.1` (`127.0.0.1:5433`).
  - Zero Phase 01 source files or downloaded `media/` archives were altered or deleted.
  - Zero credentials, `.env` secrets, or DB passwords appear in reports or captured screenshots.
