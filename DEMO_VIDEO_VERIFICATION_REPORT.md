# Demo Video & Presentation Verification Report — Hak Ki Aawaz 24 News

**Verification Date:** 2026-12-02  
**Active Demo Environment:** `http://localhost:3000/` (`hka_client_demo`, local UTF-8 PostgreSQL `18.1` on `127.0.0.1:5433`)  
**Tooling Used:** Playwright (`1.65.1`, real Google Chrome channel) + Pillow (`12.3.0`) + bundled FFmpeg (`ffmpeg-win-x86_64-v9.0.2.exe` via `imageio-ffmpeg 0.8.1`)

---

## 1. Final MP4 Video Specifications & Decode Verification

Both deliverables were verified with full FFmpeg stream inspection and end-to-end null decoding (`ffmpeg -v error -i <file> -f null -`):

| Metric | `Hak_Ki_Aawaz_24_News_Full_Demo_1080p.mp4` | `Hak_Ki_Aawaz_24_News_WhatsApp_Demo.mp4` |
|---|---|---|
| **File Size** | `100,092,028` bytes (`95.46 MB`) | `25,473,439` bytes (`24.29 MB`) |
| **Duration** | `00:07:11.68` (`431.68` seconds — within `7–9` min target) | `00:07:11.68` (`431.68` seconds) |
| **Resolution** | `1920 × 1080` (`16:9` SAR `1:1`) | `1920 × 1080` (`16:9` SAR `1:1`) |
| **Frame Rate** | `29.98 fps` (`30 tbr`) | `29.98 fps` (`30 tbr`) |
| **Video Codec & Pixel Format** | `h264 (High)` (`avc1`), `yuv420p (progressive)`, `1843 kb/s` | `h264 (High)` (`avc1`), `yuv420p (progressive)`, `461 kb/s` |
| **Audio Stream** | `aac (LC)`, `48000 Hz`, stereo (silent normalized container) | `aac (LC)`, `48000 Hz`, stereo (silent normalized container) |
| **Decode & Frame Integrity** | **Pass (`0` decode errors, `0` corrupted frames)** | **Pass (`0` decode errors, `0` corrupted frames)** |

### Representative Visual Frame Audit
Extracted and visually inspected PNG frames from both rendered MP4s (`00:03` Intro Slate, `00:18` Homepage, `01:20` Public Tour, `03:18` Videos, `03:57` Admin Login, `04:12` Dashboard, `05:18` Visual Homepage Builder, `07:07` Closing Slate):
- Branded `#172033` / `#B91620` slates display authorized `public/icon.png` emblem and crisp readable headings.
- Smooth cursor arrow and red click ripples clearly trace user navigation across links, buttons, tabs, and modals.
- Login frame displays placeholder/masked password dots (`••••••••••••`) only—zero passwords, secrets, or tokens exposed.
- Both `Full_Demo_1080p` and `WhatsApp_Demo` preserve crisp, readable Devanagari headlines and CMS controls.

---

## 2. Primary Presentation Screenshots Verification (`1920 × 1080`)

| # | Filename (`client-presentation/screenshots/`) | File Size | Image Audit |
|---|---|---|---|
| 1 | `01-premium-homepage-desktop.png` | `1,751,830` bytes | `@2x` crisp first viewport, `0` broken images |
| 2 | `02-complete-homepage-fullpage.png` | `5,110,705` bytes | Full-page end-to-end render, `39 / 39` images loaded (`0` broken) |
| 3 | `03-news-article-desktop.png` | `1,747,262` bytes | Genuine article (`news-1ej6g`), `4 / 4` images loaded (`0` broken) |
| 4 | `04-video-news-desktop.png` | `2,894,570` bytes | Video News hub, `28 / 28` local video thumbnails loaded (`0` broken) |
| 5 | `05-admin-dashboard-desktop.png` | `578,460` bytes | Live `hka_client_demo` metrics (`832` articles, `884` media, `28` videos, `4/13` ads) |
| 6 | `06-visual-homepage-builder.png` | `1,344,131` bytes | Collapsed sidebar with unclipped Desktop Live Preview rendered cleanly |
| 7 | `07-advanced-news-editor.png` | `517,923` bytes | TipTap editor, Hindi/English tabs, media controls & workflow buttons |

- **Packaged Zip:** `CLIENT_PRESENTATION_SCREENSHOTS.zip` (`13,723,736` bytes).

---

## 3. Features Covered & Limitations Noted

- **Covered Completely in Live Browser Recording:** Public Homepage scrolling walkthrough, Featured Article click-through & Back navigation, Latest & Breaking News, States/Cities dropdown + Gurugram City & Category Page `2` pagination, National/Politics/Crime/Sports/Business/Entertainment categories, Hindi Search, `हिन्दी | EN` live toggle, Light/Dark theme switch, Institutional & Legal pages (`/about`, `/contact`, `/advertise`, `/membership`, `/career`, `/certification`, `/privacy`, `/terms`), `/videos` filters (`वीडियो रिपोर्ट`, `शॉर्ट्स`, `सभी वीडियो`) + click-to-play Watch modal, `/live` (`Sansad TV` third-party notice), Secure CMS Login transition, Collapsible Dashboard, All News desk, Existing Article edit view, `[DEMO]` Article Draft creation with English variant & Media Picker modal & SERP preview & Save Draft & Preview, Breaking News Ticker Manager, Real Visual Homepage Builder (Pin Stories search modal, Mobile & Desktop live preview), Categories/Regions/Authors Taxonomy, Media Library (Grid/List toggle + Lightbox metadata modal), Advertisements Manager (`8V Digital` & `PLACEHOLDER_FLAGGED`), Videos & Live TV Admin, Users & RBAC Roles, SEO & Redirects, Submissions tabs, Global Settings/Audit/Backup UI, and closing return to Homepage.
- **Recorded Limitations / Intentional Guardrails:**
  - Third-party Live TV (`Sansad TV`) broadcast was demonstrated using the explicit third-party attribution poster card (`/live`) without streaming unverified external broadcast audio/video frames.
  - Contact/Membership/Newsletter public forms and destructive CMS backup restore were shown visually without executing state-polluting submissions or destructive resets.
  - Video includes a clean, normalized silent AAC track rather than AI narration or unapproved background music, paired with chapter title cards and `DEMO_VIDEO_CHAPTERS.txt`.

---

## 4. Database & Dataset Restoration Confirmation

Post-recording PostgreSQL verification on `hka_client_demo`:
- **Published Articles:** `832` (`totalArticles: 832` — temporary `[DEMO]` draft deleted cleanly)
- **Categories:** `43`
- **Media Assets:** `884` unique SHA-256 records (`885` manifest rows covered)
- **Videos:** `28` (`0` broken thumbnails)
- **Advertisement Placements:** `17` (`4` active, `13` placeholder-flagged inactive)
- **Active Breaking Alerts:** `5`
- **Phase 01 Source Reference & `hka_dev` (`60`-article seed):** Completely unmodified; Phase 03 deployment untouched.
