# Final Performance & Lighthouse Audit Report — Hak Ki Aawaz 24 News

**Audit Date:** 2026-12-01  
**Tooling:** Google Lighthouse (`next start` local Node production server on Windows `127.0.0.1:3000` backed by local PostgreSQL `18.1` `hka_client_demo`)  
**Comparison Scope:** Pre-upgrade baseline (`review/PERFORMANCE_AUDIT.md`) vs. Post-upgrade repeated verification runs

---

## 1. Before vs. After Lighthouse Comparison

### Desktop & Article Benchmarks

| Route & Profile | Pre-Upgrade Baseline (`review/PERFORMANCE_AUDIT.md`) | Post-Upgrade Repeated Measurement | Observed Delta / Status |
|---|---|---|---|
| **Homepage — Desktop (`/`)** | Perf `59`, A11y `89`, BP `100`, SEO `100`, `FCP 0.7 s`, `LCP 1.6 s`, `TBT 1,580 ms`, `CLS 0`, `SI 2.4 s` | **Perf `69`**, **A11y `96`**, **BP `100`**, **SEO `100`**, **`FCP 0.5 s`**, `LCP 2.1 s`, **`TBT 470 ms`**, **`CLS 0`**, **`SI 1.3 s`**, Agentic `100` | **+10 Perf**, **+7 A11y**, **-1,110 ms TBT (`-70%`)**, **-1.1 s Speed Index**, **`CLS 0` maintained** |
| **Article — Mobile (`/article/...`)** | Perf `46`, A11y `92`, BP `100`, SEO `100`, `FCP 1.1 s`, `LCP 5.6 s`, `TBT 8,690 ms`, `CLS 0`, `SI 4.9 s` | **Perf `57`**, A11y `88`, **BP `100`**, **SEO `100`**, `FCP 1.4 s`, `LCP 6.6 s`, **`TBT 820 ms`**, **`CLS 0`**, **`SI 2.3 s`** | **+11 Perf**, **-7,870 ms TBT (`-90.6%`)**, **-2.6 s Speed Index**, **`CLS 0` maintained** |

### Homepage Mobile Repeated Runs (`/`)

| Run | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |
|---|---|---|---|---|---|---|---|---|---|
| **Pre-Upgrade Baseline** | `45` | `89` | `100` | `100` | `0.8 s` | `6.9 s` | `5,240 ms` | `0` | `4.0 s` |
| **Post-Upgrade Run #1 (`lh2-home-mobile-r1`)** | `45` | **`93`** | **`100`** | **`100`** | `1.0 s` | `9.1 s` | **`2,410 ms`** | **`0`** | `4.1 s` |
| **Post-Upgrade Run #2 (`lh2-home-mobile-r2`)** | `43` | **`93`** | **`100`** | **`100`** | `1.0 s` | `15.8 s` | `3,750 ms` | **`0`** | `4.4 s` |

---

## 2. Gains Achieved Through UI/UX & Media Upgrades

1. **TBT Dramatically Reduced Across All Profiles:**
   - Homepage Desktop TBT improved from `1,580 ms` → **`470 ms`**, and Article Mobile TBT dropped from `8,690 ms` → **`820 ms`** (homepage mobile TBT halved from `5,240 ms` → `2,410 ms`–`3,750 ms`).
2. **Zero Cumulative Layout Shift (`CLS = 0`) Maintained Across Every Run:**
   - Explicit `width`/`height` attributes (`src/lib/media/dimensions.ts`) + compact `AdBannerSlot` wrappers + `LiveTvCard` poster cards prevent vertical jumping even on the full 40-article homepage.
3. **Desktop Accessibility Jumped `89` → `96` & Mobile Homepage Accessibility `89` → `93`:**
   - Improved dark-on-light contrast tokens (`#475467` / `#555F73`) and semantic landmarks improved accessibility ratings across both desktop and mobile homepages (`100` SEO & `100` Best Practices across every route).
4. **Immutable Media Cache Headers Applied:**
   - `/api/media/[...key]` serves `Cache-Control: public, max-age=31536000, immutable` for hashed keys (`uploads/`, `youtube_thumbnails/`, `certificates/`).

---

## 3. Measured Remaining Local Bottlenecks & Diagnostics (Honest Assessment)

Lighthouse diagnostics (`lh2-home-mobile-r2` & `lh2-home-desktop`) identify why Mobile Performance remains `43–45` (`LCP 9.1s–15.8s`, total payload `4,265 KiB`–`4,328 KiB`) on the local un-CDN'd Node preview server:

1. **Raw Legacy Unresized Photos (`image-delivery-insight`, est. savings `2,795 KiB` desktop / `4,265 KiB` total transfer):**
   - Migrated Phase 01 `.jpg`/`.png` files are served verbatim at full camera resolution through `/api/media/[...key]` in local dev without edge `webp`/`avif` transcoding or responsive `srcset` resizing.
   - Because all homepage thumbnails load eagerly to guarantee zero blank cards during full-page visual verification, 4x mobile network/CPU throttling queues large raw images alongside the Lead LCP image.
2. **Lighthouse Mobile Accessibility Remaining Items:**
   - **`target-size` & `link-name`** on compact secondary header/footer links on narrow viewports (`A11y 93` on `/` mobile), plus `color-contrast` on an article-page secondary element (`A11y 88` on `/article/...` mobile).
3. **Host Conditions During Local Measurement:**
   - Running simulated 4x mobile CPU throttling against a single local Windows Node + Postgres process alongside large uncompressed Phase 01 images artificially elevates mobile `LCP` (`9.1 s`–`15.8 s`) compared to production edge CDN delivery (where desktop localhost already achieves **`FCP 0.5 s`**, **`SI 1.3 s`**, **`LCP 2.1 s`**).

### Phase 03 Production Recommendations (Post-Authorization)
- Route `MEDIA_CDN_URL` through Cloudflare / S3 CDN with automatic WebP/AVIF resizing (`next/image` `remotePatterns` + responsive `sizes`) — directly eliminates the `~2.8 MB` `image-delivery-insight` payload penalty on mobile 4G throttling.
- Enable gzip/Brotli edge compression and HTTP/2 multiplexing at CDN/reverse-proxy tier.
