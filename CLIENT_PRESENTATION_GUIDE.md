# Client Presentation Package Guide — Hak Ki Aawaz 24 News

**Prepared Date:** 2026-12-02  
**Project:** Hak Ki Aawaz 24 News (`https://hakkiaawaz.in/`)  
**Demo Environment:** Local Preview Server (`http://localhost:3000/` & `http://localhost:3000/admin/login`, backed by local UTF-8 PostgreSQL `18.1` `hka_client_demo`)

---

## 1. Presentation Package Contents

| Deliverable | Path | Purpose & Format |
|---|---|---|
| **Full HD Demo Video (1080p)** | `client-presentation/videos/Hak_Ki_Aawaz_24_News_Full_Demo_1080p.mp4` | Complete `7m 11s` (`1920x1080`, `~30 fps`, H.264 MP4, `95.46 MB`) walkthrough for screen sharing, Google Drive, or client review |
| **WhatsApp / Email Optimized Video** | `client-presentation/videos/Hak_Ki_Aawaz_24_News_WhatsApp_Demo.mp4` | Same `7m 11s` (`1920x1080`, `~30 fps`, H.264 MP4, `24.29 MB`) crisp UI-readable export optimized for WhatsApp and email attachments |
| **7 Presentation Screenshots (PNG)** | `client-presentation/screenshots/01-*.png` … `07-*.png` | High-resolution (`1920x1080` viewport / full-page) clean captures without browser tabs, taskbars, or credentials |
| **Screenshots Zip Archive** | `CLIENT_PRESENTATION_SCREENSHOTS.zip` | Single-file compressed archive (`13.09 MB`) containing all 7 primary presentation PNGs |
| **Chapter Index** | `DEMO_VIDEO_CHAPTERS.txt` | Exact timestamp index (`00:00` – `07:11`) for jumping directly to public portal, video hub, or CMS modules |
| **Technical Verification Report** | `DEMO_VIDEO_VERIFICATION_REPORT.md` | FFmpeg stream telemetry, decode check (`0` errors), database isolation verification, and cleaned state proof |

---

## 2. Presentation Screenshots Overview

1. `01-premium-homepage-desktop.png` — First desktop fold (`1920x1080` `@2x`): Branding (`52px` logo), Editorial Navy utility bar (IST time & Delhi NCR AQI/weather), 20-link Hindi navigation, Breaking News ticker, Lead Story, `2x2` secondary desk, and Latest / Most Read rails.
2. `02-complete-homepage-fullpage.png` — End-to-end homepage capture (`1920x7400+` full page): All `39` images loaded (`0` broken), regional Haryana/Delhi NCR/Gurugram/Rohtak/UP sections, topical desks, `8V Digital` ads, Live TV & video shelf, Editor's Picks, newsletter, and footer.
3. `03-news-article-desktop.png` — Genuine Hindi article view (`/article/news-1ej6g`): Breadcrumb, category badge, headline, author & timestamps, high-res photo, caption, sanitized body copy, sidebar ad, and Related News.
4. `04-video-news-desktop.png` — Video News catalog (`/videos`): `@hakkiaawaz24news` channel link, `28` local video thumbnails (`19` reports + `9` Shorts), format filter buttons, and interactive player modal trigger.
5. `05-admin-dashboard-desktop.png` — Custom CMS Dashboard (`/admin`): Live `hka_client_demo` database metrics (`832` Published Articles, `1,93,853` imported historical + live database views, `5` Active Breaking Alerts, `4 / 13` Ads, `884` Media Assets, `28` Video Reports), Recent Stories, Most Read leaderboard, Audit Feed, and grouped sidebar.
6. `06-visual-homepage-builder.png` — Real Visual Homepage Builder (`/admin/homepage`, collapsed sidebar for full unclipped Desktop Preview): Category dropdown selectors, story count controls, Pinned Article picker, ad placement slots, and live `HomepageSectionsRenderer` preview.
7. `07-advanced-news-editor.png` — Article Studio (`/admin/articles/[id]`): Primary Hindi & Linked English variant tabs, headline/summary, TipTap rich text editor with live word/character counter, category/region/author controls, Featured Media library picker, and Draft/Review/Approve/Publish workflow bar.

---

## 3. Data & Security Guarantees

- **Genuine Dataset Preserved:** All `832` imported published articles, `43` categories, `884` unique SHA-256 media files (`885` manifest rows), `28` local video entries, `17` advertisement placements (`4` active `VALID`, `13` legacy `PLACEHOLDER_FLAGGED`), and `5` breaking alerts remain intact inside `hka_client_demo`.
- **Imported vs. Demo Metrics Clearly Distinguished:** Article view counts shown in the dashboard (`1,93,853`–`1,93,856`) reflect imported historical counts alongside automated E2E/demo navigation hits recorded in local PostgreSQL—never fabricated analytics.
- **No Production Side Effects:** Zero Phase 01 dataset files, production databases, live servers, or DNS records were modified; Phase 03 cutover remains held pending explicit client authorization.
