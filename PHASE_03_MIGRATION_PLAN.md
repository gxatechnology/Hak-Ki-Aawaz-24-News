# Phase 03 Migration Plan — Hak Ki Aawaz 24 News

**Status:** Drafted in Phase 02 — **DO NOT EXECUTE** without explicit owner authorization.

---

## 1. Pre-Migration Prerequisites (Owner Deliverables)
1. **Supabase / Legacy DB Export:** Obtain owner-authorized export of private tables not publicly crawlable in Phase 01 (drafts, user accounts, membership records, career CVs, contact submissions, newsletter subscribers, and real advertiser URLs/contracts).
2. **Production Infrastructure Provisioning:**
   - Managed PostgreSQL (`UTF-8`, automated daily backups, SSL required).
   - Object Storage bucket (AWS S3 or Cloudflare R2) configured via `STORAGE_DRIVER=s3`, `S3_BUCKET`, `S3_PUBLIC_BASE_URL`, and credentials.
   - Strong random `AUTH_SESSION_SECRET`, HTTPS domain `NEXT_PUBLIC_SITE_URL=https://hakkiaawaz.in`, and optional `YOUTUBE_API_KEY`.
3. **Editorial Content Sign-off:**
   - Resolve the 13 `PLACEHOLDER_FLAGGED` advertisement destination URLs (`#` / `example.com`).
   - Confirm handling of the 3 imageless articles (`news-4mrhe`, `news-8z0ny`, `0894-01`).
   - Confirm whether to import the 28 site-curated YouTube videos or backfill all ~1,568 videos from `@hakkiaawaz24news` (`UCEgs_hR5x1HDKFQwrHwQCEw`).

---

## 2. Step-by-Step Migration Execution Plan

### Step 1: Schema & RBAC Initialization
```bash
npx prisma migrate deploy
```
Create production `SUPER_ADMIN` and editorial staff accounts via secure onboarding (no dev seed passwords in production).

### Step 2: Dry-Run Full Phase 01 Import (832 Articles + 885 Media Assets)
```bash
npx tsx scripts/import-phase1.ts --dry-run
```
Verify `errors: []`, `articles.valid == 832`, `categories.valid == 43`, and `advertisements` flag summary.

### Step 3: Media Bulk Upload to S3/R2
Run the full import (`npx tsx scripts/import-phase1.ts` without `--sample=`) configured with `STORAGE_DRIVER=s3` so all 885 SHA-256 verified files in `media/` are uploaded idempotently and linked in `MediaAsset`.

### Step 4: Legacy URL & SEO Verification
- Populate `SeoRedirect` table from `old_url_registry.csv` for any changed paths (e.g., `/category/uttar-pradesh -> /category/utter-pardesh`, `/home -> /`, `/news -> /latest`).
- Verify all 832 `/article/<slug>` and 43 `/category/<slug>` URLs resolve with HTTP `200` and preserve canonical tags + `NewsArticle` JSON-LD.

### Step 5: Staging Cutover, Smoke Tests & DNS Switch
1. Deploy Next.js production build to staging URL and run Playwright smoke suite (`npm run test:e2e` against staging).
2. Run Lighthouse & Core Web Vitals audit on staging `/` and `/article/<slug>`.
3. Lower DNS TTL 24 hours before cutover, switch DNS to new hosting, verify SSL/TLS + Cloudflare caching headers, and submit `/sitemap.xml` + `/news-sitemap.xml` in Google Search Console.
4. Monitor `/api/health`, `AuditLog`, and 404 logs (`SeoRedirect` hit counts) for 72 hours post-launch.
