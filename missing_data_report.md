# Missing Data & Owner Export Request Report — Hak Ki Aawaz 24 News

**Audit Date:** 2026-12-01  
**Source Domain:** `https://hakkiaawaz.in/`  
**Scope:** Authorized public extraction (Playwright + Antigravity Browser Agent), `sitemap.xml`, and local Phase 1 / SiteOne artifacts. Restricted routes (`/admin`, `/api/`, `/verify/`) were strictly respected and **not** accessed.

---

## 1. Summary of Resolved vs. Remaining Gaps

While public extraction resolved all 832 published articles, all 43 categories, all 27 Phase 1 headline candidates, all public static/legal pages, official social links, YouTube Channel ID, and 885 public media assets, several items either are **not publicly published** on the website or reside behind **restricted/authenticated routes**.

---

## 2. Publicly Missing / Incomplete Data (Observed on Live Public Pages)

1. **Physical Office Address (`business_information.json` -> `physical_address: null`)**
   - Checked `/about`, `/contact`, `/privacy`, `/terms`, `/ads-policy`, `/certification`, and homepage `<footer>`.
   - Phone (`+91 98714 91733`) and email (`hakkiaawaznews24@gmail.com`) are published, but no physical street address or registered office address is listed anywhere on the public site.

2. **Articles Missing Featured Images (3 of 832 articles)**
   - The following 3 articles returned HTTP 200 with full headline, body, author, and date, but had no `<figure><img>` or `NewsArticle.image` in JSON-LD:
     - `https://hakkiaawaz.in/article/news-4mrhe`
     - `https://hakkiaawaz.in/article/news-8z0ny`
     - `https://hakkiaawaz.in/article/0894-01`

3. **Advertisement Destination URLs & Advertiser Metadata (`advertisements.json`)**
   - Of the 17 observed banner creative placements (12 unique binary SHA-256 creatives):
     - Only **8V Digital** (`https://www.8vdigital.com`) has a real external advertiser destination URL.
     - **7 banner placements** link to `#` (`flora green`, `saini auto`, `saini automobiles`, `pandit ji`, `gps`, `add1`, `floora`).
     - **5 banner placements** link to the placeholder `https://example.com` (`pandit`, `spjt group`, `cm nayab saini`, `hka`, `flora green` sidebar).
   - Official advertiser business names, advertiser contact details, campaign start/end dates, impression/click quotas, and billing records are not publicly exposed.

4. **Full Historical YouTube Video Catalog (`social_media_links.json`)**
   - The official YouTube channel (`@hakkiaawaz24news`, Channel ID: `UCEgs_hR5x1HDKFQwrHwQCEw`) reports **1,568 videos** on YouTube and in the site footer.
   - The public `https://hakkiaawaz.in/videos` page lists **28 videos** (`वीडियो रिपोर्ट` and `SHORTS`), all of which are captured in `social_media_links.json`.
   - The remaining ~1,540 videos on YouTube are not linked on `hakkiaawaz.in/videos` and require YouTube Data API / YouTube Studio export if full historical video migration into the CMS is desired.

5. **Empty Category Pages (21 of 43 categories)**
   - All 43 categories in `sitemap.xml` returned HTTP 200, and 22 categories contain published articles (832 total).
   - 21 state/section categories currently have `0` published articles (`placement`, `uttarakhand`, `jammu-kashmir`, `andhra-pradesh`, `arunachal-pradesh`, `assam`, `goa`, `gujarat`, `jharkhand`, `karnataka`, `kerala`, `manipur`, `meghalaya`, `mizoram`, `nagaland`, `odisha`, `sikkim`, `tamil-nadu`, `telangana`, `tripura`, `west-bengal`).

6. **Minor Source Data Anomalies Preserved Verbatim**
   - **Footer Tagline Text:** The live footer contains `उठाएंगे जनता की आवाज के ऑप्शन आपकी आवाज में आपका स्वागत है अमित शाह के`, whereas screenshots/brand usage use `उठाएंगे जनता की आवाज`. Both are preserved in `business_information.json` (`tagline_clean` vs. `tagline_footer_verbatim`).
   - **Category Slug Typo:** Uttar Pradesh uses `/category/utter-pardesh` in live URLs and `sitemap.xml` — preserved verbatim in `categories.json` and `old_url_registry.csv` for SEO 301 redirect mapping.
   - **Duplicate Headlines:** 5 headlines appear across multiple `/article/...` slugs (including `"बाईक चोरी करने के मामले में 01 आरोपी गिरफ्तार।"` appearing 3 times across `news-gap40`, `news-5jnwx`, and `news-i47qk`).
   - **Legacy Broken Asset:** `https://hakkiaawaz.in/_vercel/insights/script.js` returned HTTP `404` in the original SiteOne report (expected when migrating off Vercel Insights).
   - **External Digital Card Link:** `https://worldrisetech.com/hak-ki-aawaz/index.html` was found in the official YouTube channel bio (`@hakkiaawaz24news`), marked as external/not independently audited.

---

## 3. Restricted / Private CMS Data Not Accessible Without Owner Export

Per `robots.txt` (`Disallow: /admin`, `Disallow: /api/`, `Disallow: /verify/`) and authentication boundaries, the following data was **not** accessed and requires an **authorized Supabase / CMS database export** from the website owner prior to Phase 2:

1. **Supabase Database Tables (disclosed in `/privacy`)**
   - Unpublished/draft/scheduled/archived news articles (beyond the 832 live public articles).
   - Full user, reporter, and admin accounts (roles, emails, credentials/hashes).
   - Membership applications & issued ID cards/certificates (names, father/guardian names, phone numbers, addresses, Aadhaar/PAN verification documents, payment records for the ₹1,000 fee, verification tokens behind `/verify/`).
   - Career job applications & uploaded CVs/resumes from `/career`.
   - Contact form submissions from `/contact` and advertising inquiries from `/advertise`.
   - Newsletter subscriber email list.
   - Advertisement campaign database (real advertiser details, destination URLs, schedules, impressions/click logs).
   - Google AdSense publisher ID / ad unit configuration (referenced in `/ads-policy`, not active on crawled public pages).
   - Raw analytics / visitor event logs (note: public `views_count` per article and 30-day pageviews `1,75,413` are already captured).

---

## 4. Recommended Owner Action Checklist Before Phase 2

- [ ] Export Supabase tables (articles, categories, authors, ads, members, applications, subscribers) in JSON/CSV/SQL format.
- [ ] Confirm official registered office / editorial address (if any) for About/Contact/Schema markup.
- [ ] Provide real advertiser names and destination URLs for the `#` and `https://example.com` banner slots.
- [ ] Confirm whether the 3 imageless articles (`news-4mrhe`, `news-8z0ny`, `0894-01`) should retain no image or receive fallback covers.
- [ ] Confirm whether only the 28 site-embedded YouTube videos or the full ~1,568 YouTube channel library should be imported in Phase 2.
