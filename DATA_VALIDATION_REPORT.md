# Phase 02 Mandatory Data Validation Report

**Validation Timestamp:** 2026-12-01  
**Gate Status:** **PASS**  
**Critical Integrity Failures:** 0

---

## 1. File Presence & Baseline Count Verification

| Dataset / Artifact | Expected Baseline | Observed Actual | Status |
|---|---|---|---|
| `news_articles.json` | 832 | 832 | PASS |
| `news_articles.csv` | 832 | 832 | PASS |
| `categories.json` | 43 | 43 | PASS |
| `media_manifest.csv` | 885 | 885 | PASS |
| `social_media_links.json` (videos) | 28 | 28 | PASS |
| `advertisements.json` (banner placements) | 17 | 17 | PASS |
| `old_url_registry.csv` | 947 | 947 | PASS |
| `all_urls.csv` | 1,881 | 1881 | PASS |
| `master_dataset.json` | Valid JSON | Valid (`len=8`) | PASS |
| `business_information.json` | Valid JSON | Valid (`len=18`) | PASS |
| `legal_pages.json` | Valid JSON | Valid (`len=5`) | PASS |
| `missing_data_report.md` & `final_audit_report.md` | Present | Present | PASS |
| `media/` directory | 885 assets | 885 verified on disk | PASS |

---

## 2. Schema, Uniqueness, Checksum & Relationship Checks

- **Unique article slugs:** 832/832 (duplicates: 0)
- **Unique article URLs:** 832/832 (duplicates: 0)
- **Unique category slugs:** 43/43 (duplicates: 0)
- **Unique `old_url_registry.csv` URLs:** 947/947 (duplicates: 0)
- **Unique `all_urls.csv` URLs:** 1881/1881 (duplicates: 0)
- **Articles missing required fields (`slug`, `url`, `headline`, `body_text`, `author`):** 0
- **Articles with invalid ISO-8601 timestamps:** 0
- **Articles with unmapped category references:** 0
- **Articles with missing local media path on disk:** 0
- **Media SHA-256 checksum mismatches (re-hashed all 885 files):** 0
- **Media files missing from `media/`:** 0
- **UTF-8 / Hindi text check:** All 832 articles decoded cleanly as UTF-8 with non-empty body text (`<5 chars`: 0).

---

## 3. Known Non-Blocking Data Quality Observations (Handled in Phase 02 Design)

1. **Articles Missing Featured Images (3):**
   - Preserved with `featuredImage = null` (public UI uses clean editorial fallback typography/card layout):
     - `https://hakkiaawaz.in/article/news-4mrhe`
     - `https://hakkiaawaz.in/article/news-8z0ny`
     - `https://hakkiaawaz.in/article/0894-01`

2. **Duplicate Headlines (5 headline groups, preserved without deletion):**
   - Each record has a distinct `slug` and canonical `url`; all are preserved:
     - `बाईक चोरी करने के मामले में 01 आरोपी गिरफ्तार।` (3 records)
     - `अवैध मादक पदार्थ उपलब्ध कराने वाला 01 आरोपी गिरफ्तार।*` (2 records)
     - `अवैध हथियार सहित 01 आरोपी गिरफ्तार, कब्जा से 01 देशी पिस्टल बरामद।*` (2 records)
     - `निवेश के नाम पर ठगी करने वाले साइबर ठगों को बैंक खाता उपलब्ध कराने वाला 01 आरोपी गिरफ्तार।` (2 records)
     - `दशहरे पर पुरानी आईटीआई मैदान के आसपास आठ जगह नाकाबंदी, शाम 5 बजे से यातायात प्रतिबंधः एसपी` (2 records)

3. **Empty Categories (21 of 43 categories):**
   - Categories with 0 articles: `placement, uttarakhand, jammu-kashmir, andhra-pradesh, arunachal-pradesh, assam, goa, gujarat, jharkhand, karnataka, kerala, manipur, meghalaya, mizoram, nagaland, odisha, sikkim, tamil-nadu, telangana, tripura, west-bengal`

4. **Invalid / Placeholder Advertiser Destinations (13 of 17 placements):**
   - Only `8V Digital` (`https://www.8vdigital.com`, 4 placements: `ad_02`, `ad_08`, `ad_15`, `ad_17`) has a valid live URL.
   - The remaining 13 placements point to `#` or `https://example.com` and will be imported as **`FLAGGED` / `DRAFT` (`isActive = false`, `destinationStatus = PLACEHOLDER_FLAGGED`)** rather than activated on the public site:
     - `ad_01` (`flora green` / `footer`): `#`
     - `ad_03` (`pandit` / `footer`): `https://example.com`
     - `ad_04` (`saini auto` / `main`): `#`
     - `ad_05` (`spjt group` / `main`): `https://example.com`
     - `ad_06` (`cm nayab saini` / `main`): `https://example.com`
     - `ad_07` (`pandit ji` / `main`): `#`
     - `ad_09` (`gps` / `main`): `#`
     - `ad_10` (`add1` / `main`): `#`
     - `ad_11` (`floora` / `main`): `#`
     - `ad_12` (`saini automobiles ` / `sidebar`): `#`
     - `ad_13` (`hka ` / `sidebar`): `https://example.com`
     - `ad_14` (`gps` / `sidebar`): `#`
     - `ad_16` (`flora green` / `sidebar`): `https://example.com`

5. **External / Unverified Social & Bio Links:**
   - Official profiles (YouTube `@hakkiaawaz24news` / `UCEgs_hR5x1HDKFQwrHwQCEw`, Facebook, Instagram, X, WhatsApp) are verified.
   - Digital card URL from YouTube bio (`https://worldrisetech.com/hak-ki-aawaz/index.html`) is marked `external_unverified` and not auto-activated.
   - Live TV embed (`drzF8Tldkik`, Sansad TV) is marked `third_party_embed = true` (`isOfficialChannelVideo = false`).

---

## 4. Gate Decision

All critical integrity, count, uniqueness, UTF-8, foreign-key, and SHA-256 media checksum checks passed with **0 critical failures**. Phase 02 development is authorized to proceed while preserving all Phase 01 artifacts untouched.
