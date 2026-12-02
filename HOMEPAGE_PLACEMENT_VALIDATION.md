# Homepage Content Placement & Deduplication Validation Report

**Validation Date:** 2026-12-01  
**Target URL:** `http://localhost:3000/` (`hka_client_demo` database — `832` published articles across `43` categories)  
**Verified Renderer:** `HomepageSectionsRenderer` (`src/components/public/HomepageSectionsRenderer.tsx`) & `src/lib/services/public-data.ts`

---

## 1. Rendered Homepage Section Inventory (Observed Live DOM Metrics)

Inspected directly in headless Google Chrome (`1440x900`) against the running Next.js production server:

| Order | Rendered Section Heading | Layout Role | Anchor Links (`<a href="/article/...">`) | Images Rendered | Height (`px`) |
|---|---|---|---|---|---|
| 1 | **Hero Split Lead Story** (`मतदाता सूची में नाम जुड़वाने...`) | Lead Story + `2x2` Secondary Grid + Hero Rail | `23` (card img + headline links + 3 bullets + rail links) | `5` | `788 px` |
| 2 | **ताज़ा खबरें** (*Latest News*) | Primary Latest Feed Grid | `12` | `7` | `718 px` |
| 3 | **गुरुग्राम विशेष** (*Gurugram Special*) | Regional Desk (`gurugram`) | `6` (`3` story cards) | `3` | `465 px` |
| 4 | **रोहतक समाचार** (*Rohtak News*) | Regional Desk (`rohtak`) | `6` (`3` story cards) | `3` | `425 px` |
| 5 | **लाइव टीवी और वीडियो रिपोर्ट** | Live TV Poster + 4 Video Reports (`live-tv-split`) | `0` article cards (`4` video cards + Live TV) | `5` | `613 px` |
| 6 | **अपराध व कानून** (*Crime*) | Topical Desk (`crime`) | `8` (`4` story cards) | `4` | `366 px` |
| 7 | **राष्ट्रीय व राजनीति** (*National / Politics*) | Topical Desk (`national`) | `6` (`3` story cards) | `3` | `401 px` |
| 8 | **खेल जगत** (*Sports*) | Topical Desk (`sports`) | `6` (`3` story cards) | `3` | `446 px` |
| 9 | **उत्तर प्रदेश और उत्तर भारत** (*Uttar Pradesh / North India*) | Regional Desk (`utter-pardesh` / North) | `6` (`3` story cards) | `3` | `401 px` |
| 10 | **संपादक की पसंद** (*Editor's Picks*) | Compact Headline List (`list-compact`) | `5` (`5` headline-only rows) | `0` | `187 px` |
| 11 | **रोज़ की ताज़ा खबरें सीधे अपने ईमेल पर पाएं** | Newsletter Signup Module | `0` | `0` | `128 px` |

- **Total Homepage Unique Articles Linked:** **`40` distinct published stories** across `78` article anchor elements (each card contains clickable image + clickable headline anchors to the same story URL).
- **Total Homepage Images:** **`39` rendered `<img>` tags (`0` broken / `0` blank images)**.

---

## 2. Category Isolation & Deduplication Verification

### Cross-Category Integrity
- Each topical and regional shelf queries only its assigned category taxonomy and subtracts globally displayed `usedSlugs` before selecting stories (`src/lib/services/public-data.ts`).
- **Result:** **Zero unrelated category bleed** across `गुरुग्राम विशेष`, `रोहतक समाचार`, `अपराध व कानून`, `राष्ट्रीय व राजनीति`, `खेल जगत`, and `उत्तर प्रदेश और उत्तर भारत`.
- Sections with zero eligible remaining articles are hidden automatically rather than padded with duplicate headlines or mismatched categories.

### Lead Hero vs. Rail & Editor's Picks Observation
- Inside the Hero + Top Rail and `संपादक की पसंद` (`list-compact`), a small subset (`5` Editor's Picks headlines stored with `isEditorsPick: true` in recent Phase 01 articles — e.g., `/article/news-uirek`, `/article/news-rg0jj`, `/article/news-1aobj`) also appeared among the most recent Hero right-rail items; every topical category grid below the fold remained strictly deduplicated (`40` unique article routes rendered across the page).

---

## 3. Advertisement & Video Integration Placement

- **Advertisement Banners (`AdBannerSlot.tsx`):**
  - Displays rotated valid campaigns (`8V Digital`, `4` active placements in DB) inside compact, aspect-preserved `object-contain` frames without vertical empty padding boxes.
  - All `13` legacy placements carrying `#`, `example.com`, or unverified URLs remain cleanly suppressed (`isActive: false`, `PLACEHOLDER_FLAGGED`).
- **Live TV & Video Split (`LiveTvCard.tsx`, `HomepageSectionsRenderer.tsx`):**
  - Renders `1` click-to-play Live TV poster + `4` local video thumbnails (`/api/media/youtube_thumbnails/...`) with visible crimson Play controls—zero raw dark `<iframe>` boxes or unloaded black video containers.
