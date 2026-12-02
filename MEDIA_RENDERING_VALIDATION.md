# Media Rendering, Storage & Thumbnail Validation Report

**Validation Date:** 2026-12-01  
**Verified Database:** `hka_client_demo` (full Phase 01 import) + `/api/media/[...key]` asset server (`src/app/api/media/[...key]/route.ts`)  

---

## 1. Full Dataset Media Inventory (`885` Manifest Rows → `884` Unique Assets)

- **Source Manifest (`media_manifest.csv`):** All `885` cataloged rows carry `download_status: downloaded` (`0` failed or missing source files).
- **Physical Deduplication:** `media/favicon.ico` appears in `2` manifest rows, resulting in **`884` unique physical `MediaAsset` records** stored in `hka_client_demo` with verified **SHA-256 checksums** (`sha256` column).
- **Dimension Extraction (`src/lib/media/dimensions.ts`):** Pure Node header parser captures intrinsic `width` and `height` across PNG, JPEG, WEBP, and GIF uploads and Phase 01 imports so `<img>` tags reserve layout dimensions cleanly (`CLS = 0`).
- **Articles Missing Original Photos Preserved (`829 / 832`):** All `3` Phase 01 articles without original featured images render with a dignified, typo-safe editorial fallback card (`ArticleCard.tsx`) rather than fabricated images or broken `<img>` tags (`src=""`).

---

## 2. Video Thumbnail Localization (`28 / 28` Local Assets)

In pre-upgrade audits, homepage/video cards referencing remote YouTube CDN thumbnails occasionally timed out or rendered black boxes under restrictive networks/headless captures.

- **Fix Implemented (`src/lib/services/import-phase1.ts`):**
  - Pointed all `28` `Video` database records (`19` landscape video reports + `9` vertical `9:16` Shorts) to verified local files stored inside `media/youtube_thumbnails/` served cleanly at `/api/media/youtube_thumbnails/<id>.jpg`.
- **Live Verification (`http://127.0.0.1:3000/videos`):**
  - Inspected in headless Google Chrome: **`totalImages: 28`**, **`localThumbCount: 28`**, **`broken: 0`**.
  - Interactive YouTube embed opens inside a crisp click-to-play modal player rather than loading `28` heavy third-party `<iframe>` scripts on initial paint.

---

## 3. Live DOM Image Rendering Results Across Screenshots (`18 / 18` Captures)

| Surface / Route | Observed Images | Broken / Unloaded Images | Notes |
|---|---|---|---|
| **Homepage (`/`)** | `39` images (news cards + `4` video thumbnails + Live TV + ad creatives + logo) | **`0`** (`brokenImages: 0`) | Above-fold Lead uses `fetchPriority="high"`; full-page capture renders all images without lazy scroll blanks |
| **Videos Hub (`/videos`)** | `28` local video thumbnails (`19` reports + `9` Shorts) | **`0`** (`broken: 0`) | Dedicated `9:16` Shorts shelf & format filter tabs |
| **Live TV (`/live`)** | `1` poster card (`Sansad TV` third-party attribution visible) | **`0`** (`imgsBroken: 0`) | Click-to-play poster card prevents dark blank iframe box |
| **Screenshot Suite (`18` PNGs)** | Full desktop, tablet (`768x1024`), mobile (`390x844`), public & admin routes | **`0` broken images** | Packaged in `CLIENT_DEMO_SCREENSHOTS.zip` (`10,079,549` bytes) |

---

## 4. Caching & Upload Security Hardening

- **Immutable Caching (`/api/media/[...key]/route.ts`):** Assets under hashed/immutable directories (`uploads/`, `youtube_thumbnails/`, `certificates/`) return `Cache-Control: public, max-age=31536000, immutable` alongside `X-Content-Type-Options: nosniff`.
- **Active SVG Defense:** New `image/svg+xml` uploads are blocked in `ALLOWED_MEDIA_MIMES` (`src/lib/storage/index.ts`), and any legacy SVGs served via `/api/media/[...key]` carry `Content-Security-Policy: default-src 'none'; sandbox`.
- **Reference-Safe Deletion (`src/app/api/admin/media/route.ts`):** Prevents accidental deletion (`HTTP 409`) of media currently referenced by articles or active ad placements unless explicitly confirmed (`?force=true`), while exposing `usageCount` and SHA-256 `isDuplicate` indicators in the Admin Media Library UI.
