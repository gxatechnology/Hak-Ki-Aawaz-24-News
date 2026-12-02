# Phase 1 Final Audit & Extraction Report — Hak Ki Aawaz 24 News

**Project:** Hak Ki Aawaz 24 News (`https://hakkiaawaz.in/`)  
**Phase:** Phase 1 — Advanced Data Extraction Continuation  
**Completion Date:** 2026-12-01  
**Compliance:** Respects `robots.txt` (`Allow: /`, `Disallow: /admin`, `Disallow: /api/`, `Disallow: /verify/`). Zero authentication bypasses, zero CAPTCHA bypasses, zero CSS/UI/template copying.

---

## 1. Executive Summary: Phase 1 Partial vs. Continuation Results

| Metric | Phase 1 Partial Dataset (SiteOne) | Phase 1 Continuation (Final) | Status |
|---|---|---|---|
| **Robots.txt Status** | Flagged homepage `DENY (robots.txt)` due to parser choking on Cloudflare `Content-Signal` | Verified live `robots.txt`: `Allow: /` for `*`; `Disallow: /admin`, `/api/`, `/verify/` | Resolved |
| **Sitemap URLs** | `1` (`https://hakkiaawaz.in/` only) | `883` live URLs in `sitemap.xml` (`832` articles, `43` categories, `8` static) + `4` additional public static pages + `60` pagination URLs | Resolved |
| **HTML Pages Crawled** | `1` (homepage only) | `947` public HTML pages (`12` static/utility + `43` category roots + `60` category pagination + `832` articles), all HTTP `200` | Complete |
| **News Articles Extracted** | `0` articles (`27` headline candidates only) | `832` complete articles (`100%` HTTP `200`, `100%` with body, headline, author, ISO dates, SEO metadata) | Complete |
| **27 Partial Headlines Mapped** | `0 / 27` mapped to URLs | `27 / 27` (`100%`) mapped to exact `/article/...` URLs (`29` article records due to 1 headline appearing in 3 slugs) | Complete |
| **Categories Verified** | `19` labels (all `url: null`) | `43` categories verified HTTP `200` (`22` populated, `21` empty), parent hierarchy & pagination extracted | Complete |
| **YouTube Channel & Videos** | `3` unverified thumbnail video IDs | Official Channel ID `UCEgs_hR5x1HDKFQwrHwQCEw` (`@hakkiaawaz24news`) verified; `28` site videos cataloged; `3/3` Phase 1 IDs confirmed owned; `1` third-party Live embed (`drzF8Tldkik`, Sansad TV) distinguished | Complete |
| **Official Social Profiles** | All `null` | Facebook, Instagram, X, YouTube, and WhatsApp verified from header, footer, `/contact`, and YouTube bio; share buttons separated | Complete |
| **Media Manifest & Files** | `43` unverified URL candidates (`0` downloaded) | `885` unique media URLs verified HTTP `200` & downloaded (`86.36 MB`, `857` unique SHA-256 hashes, `0` failures) | Complete |
| **Legal, Business & Ads** | Partial contact/tagline from screenshots | Complete text of `/about`, `/contact`, `/membership`, `/career`, `/privacy`, `/terms`, `/advertise`, `/ads-policy`, `/certification`, `/live`, plus `17` banner ad placements (`12` unique binary creatives) and `1` in-feed house ad | Complete |

---

## 2. Robots.txt & Compliance Findings

Fetching `https://hakkiaawaz.in/robots.txt` (HTTP `200`) revealed why the initial SiteOne Crawler (v1.0.8.20240824) stopped after 1 HTML page:
1. Cloudflare prepends a `# BEGIN Cloudflare Managed content` block using the newer `Content-Signal: search=yes,ai-train=no,use=reference` directive and specific AI bot rules.
2. The site owner's rules at the bottom state:
   - `User-Agent: *` -> `Allow: /`
   - `Disallow: /admin`, `Disallow: /api/`, `Disallow: /verify/`
   - `Sitemap: https://hakkiaawaz.in/sitemap.xml`

All extraction in this continuation phase operated strictly on public `Allow: /` routes via Playwright (Chromium) and the Antigravity browser agent at polite rates, and **never** accessed `/admin`, `/api/`, or `/verify/`.

---

## 3. Content & Taxonomy Breakdown

### 3.1 Articles (`news_articles.json`, `news_articles.csv`)
- **Total Articles:** `832` (exact 1:1 match between `sitemap.xml` `/article/...` entries and category pagination discovery).
- **Completeness:**
  - `832 / 832` HTTP `200`
  - `832 / 832` have `headline`, `summary`, `body_text`, `body_paragraphs`, `author`, `published_at`, `modified_at`, `category`, and `NewsArticle` JSON-LD + OpenGraph/Twitter SEO metadata.
  - `829 / 832` have featured images verified & downloaded locally (`3` articles have no featured image in the source CMS: `news-4mrhe`, `news-8z0ny`, `0894-01`).
- **Date Range:** `2026-09-26T01:05:33.046Z` to `2026-11-30T15:25:42.876Z`.
- **Authors / Reporters:**
  - `Ravinder Kataria`: `466` articles
  - `Girish Saini`: `273` articles
  - `Ishita Agrawal`: `82` articles
  - `Lakshita`: `10` articles
  - `Anita`: `1` article (`"Anita "` in raw JSON-LD)
- **Additional Archive Probes:** `/archive`, `/archives`, `/news`, `/tags`, `/epaper`, `/disclaimer`, `/rss.xml`, and `/feed` all returned HTTP `404` — confirming that all public articles live under `/article/<slug>` and `/category/<slug>(/page/<N>)`.

### 3.2 Categories (`categories.json`)
- **Total Categories:** `43` (all HTTP `200`), spanning national/topical categories (`Politics`, `International`, `National`, `Crime`, `Sports`, `Business`, `Entertainment`, `Placement`) and state/city categories (`Haryana` with children `Gurugram` `180`, `Rohtak` `112`, `Panchkula` `3`; `Delhi NCR` `37`; `Uttar Pradesh` `/category/utter-pardesh` `79`; `Punjab` `11`; `Chandigarh` `11`; `Bihar` `4`; `Himachal Pradesh` `3`; `Rajasthan` `3`; `Madhya Pradesh` `2`; `Maharashtra` `2`; `North India` `1`; `Chhattisgarh` `1`; plus `21` empty state categories).
- **Pagination:** Every category's stated article count (`X खबरें`) matched the crawled paginated card count 100% across all `60` `/category/<slug>/page/<N>` pages.

### 3.3 Social Media, YouTube & Videos (`social_media_links.json`)
- **Official Profiles Verified:**
  - **YouTube Channel:** `hak ki aawaz 24 news` (`@hakkiaawaz24news`) | Channel ID: `UCEgs_hR5x1HDKFQwrHwQCEw` | Canonical URL: `https://www.youtube.com/channel/UCEgs_hR5x1HDKFQwrHwQCEw` (`4.77K subscribers`, `1,568 videos`, `1,281,716 views`, joined `Aug 22, 2016`).
  - **Facebook:** `https://www.facebook.com/share/1PTQ1Ho9RN/`
  - **Instagram:** `https://www.instagram.com/hakkiaawaz24news`
  - **X (Twitter):** `https://x.com/HakkiAawaz`
  - **WhatsApp (Direct Contact):** `https://wa.me/919871491733` (`+91 98714 91733`)
  - **Digital Card (from YouTube bio):** `https://worldrisetech.com/hak-ki-aawaz/index.html` (external, not crawled).
- **Video Verification:**
  - `28` videos extracted from `https://hakkiaawaz.in/videos` (`वीडियो रिपोर्ट` & `SHORTS`).
  - All 3 Phase 1 candidate IDs (`HMFvJA9hqGM`, `o_tZeuqMQbc`, `eI2JyxQtKu8`) verified on `@hakkiaawaz24news`.
  - Live TV iframe (`https://www.youtube.com/embed/drzF8Tldkik?autoplay=0`, `"सांसद टीवी लाइव"`) verified as third-party channel `Sansad TV` (`/@SansadTV`).
  - Article & video share buttons (`wa.me/?text=...`, `facebook.com/sharer/...`, `twitter.com/intent/tweet?...`) explicitly separated from official profile links.

### 3.4 Business, Static & Legal Pages (`business_information.json`, `legal_pages.json`)
- Extracted verbatim text, metadata, and images for:
  - `/about`, `/contact`, `/membership` (₹1,000 one-time fee, Aadhaar & PAN verification), `/career` (9 open positions), `/advertise`, `/live`, `/videos`
  - Legal/compliance pages: `/privacy`, `/terms`, `/ads-policy` (all last updated `5 October 2026`), plus `/certification` (3 media/society accreditation images downloaded).
  - Footer reach metrics: `1,75,413` website pageviews (30 days), `12.8 लाख+` YouTube views, `1,568` video reports.

### 3.5 Advertisements (`advertisements.json`)
- Cataloged **17 banner placements** across homepage, category, article, and video pages (**12 unique binary SHA-256 creatives**), plus **1 in-feed text house ad** linking to `/advertise`.
- Observed advertiser labels (`alt` attributes): `8V Digital` (`https://www.8vdigital.com`), `Saini Automobiles`, `Flora Green / Floora Vatika`, `GPS`, `SPJT Group`, `Pandit Ji`, `CM Nayab Saini`, `HKA`, and `add1`.
- Flagged placeholder target links (`#` and `https://example.com`) in `missing_data_report.md`.

### 3.6 Media & SEO Migration (`media_manifest.csv`, `old_url_registry.csv`, `all_urls.csv`)
- **Media:** `885 / 885` unique original URLs verified HTTP `200` and downloaded into `media/` (`86.36 MB`, `857` unique SHA-256 hashes, `0` failed downloads).
- **SEO URL Registry:** `947` old public URLs (`832` articles + `43` categories + `60` pagination pages + `12` static/utility pages) preserved in `old_url_registry.csv` for 301 redirect mapping.
- **Complete URL Catalog:** `1,881` total URLs (including media, probes, restricted routes, and external social/video URLs) recorded in `all_urls.csv`.

---

## 4. Delivered Files Checklist

All required files have been generated in `c:\Users\tauqe\Documents\Hak_Ki_Aawaz_24_News\`:
- `all_urls.csv`
- `news_articles.json`
- `news_articles.csv`
- `social_media_links.json`
- `categories.json`
- `business_information.json`
- `advertisements.json`
- `media_manifest.csv`
- `old_url_registry.csv`
- `legal_pages.json`
- `master_dataset.json`
- `missing_data_report.md`
- `final_audit_report.md`
- Plus local downloaded media archive in `media/` (`885` files).

---

## 5. Strict Stop Gate Confirmation

- No frontend, backend, database, or admin panel code has been developed.
- No CSS, colors, UI, UX, templates, or source code from the old website were copied.
- Ready for Phase 2 planning upon user review of `missing_data_report.md` and owner database export decisions.
