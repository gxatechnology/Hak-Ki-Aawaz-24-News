# Custom CMS Admin Panel User Guide

**Access URL:** `/admin/login` (protected server-side; unauthenticated requests redirect to `/admin/login`).

## 1. Roles & Capabilities
- **SUPER_ADMIN / ADMIN:** Full access to all modules, users, roles, audit logs, and backups.
- **EDITOR:** Create/edit any article, review, approve, schedule, publish, manage breaking news, homepage builder, taxonomy, videos, and SEO redirects.
- **REPORTER:** Draft articles, upload media, and submit stories (`IN_REVIEW`); cannot self-publish or modify system settings.
- **AD_MANAGER:** Manage advertisers, ad campaigns, banner placements, and view ad performance.
- **MEDIA_MANAGER:** Upload/curate media assets and manage official YouTube video entries.

## 2. Core Editorial Workflows

### Creating & Publishing an Article (`/admin/articles` → `Create Article`)
1. Enter the Hindi (or primary) **Headline**, **Subheadline**, **Summary**, and write rich text in the **TipTap Editor**.
2. Optionally switch to **Linked English Variant** to provide an English translation for the article's `हिंदी | English` toggle.
3. Select **Category**, **Region**, **Author**, **Featured Media**, and optional **Breaking / Featured / Editor's Pick** flags.
4. Configure **URL Slug** and **SEO / OpenGraph** fields, click **Preview** to inspect rendering, then click **Save Draft**, **Submit for Review**, **Approve**, **Schedule**, or **Publish Live**.
5. Every save records a numbered snapshot in **Revision History** and invalidates public caches on publish.

### Breaking News Ticker (`/admin/breaking`)
- Add manual breaking headlines or bind directly to any published article.
- Configure **Priority**, **Starts At / Expires At** timestamps, **Active/Disabled** toggle, **Scroll Speed (10–120s)**, and **Pause on Hover/Focus**.

### Drag-and-Drop Homepage Builder (`/admin/homepage`)
- Drag sections vertically using the grip handle to reorder the homepage.
- Edit **English/Hindi titles**, **Layout Variant** (`hero-split`, `grid-3`, `grid-4`, `list-compact`, `regional-tabs`, `live-tv-split`, `ad-banner`, `newsletter-cta`), **Story Count**, **Category Slug**, **Pinned Article Slugs**, and **Ad Slot Key**.
- Toggle **Desktop / Mobile Preview**, click **Save Draft**, **Publish Layout**, or **Restore** any previous version from Layout Version History.

### Advertisement Manager (`/admin/ads`)
- Create advertisers and campaigns, then attach placements to slots (`HOMEPAGE_MAIN_TOP`, `SIDEBAR_UPPER`, `FOOTER_TOP`, etc.).
- Placeholder URLs (`#`, `https://example.com`) are automatically flagged `PLACEHOLDER_FLAGGED` and blocked from activation until replaced with valid `https://` URLs.

### Other Modules
- **Media Library (`/admin/media`):** Multipart upload with MIME & magic-byte validation (`JPG`, `PNG`, `WEBP`, `SVG`, `PDF`, max 10MB).
- **Videos & Live TV (`/admin/videos`):** Add official `@hakkiaawaz24news` videos, trigger YouTube Data API sync (falls back cleanly when API key is absent), and manage third-party Live TV embeds.
- **SEO & Legal (`/admin/seo`):** Manage `301`/`302` legacy redirects and edit Legal/Static pages in TipTap.
- **Inbox (`/admin/submissions`):** Review Contact messages, Membership applications (Aadhaar/PAN masked), Career applications, and Newsletter subscribers.
- **Settings & Backup (`/admin/settings`):** Edit official social URLs, view Audit Logs, run Phase 01 Import Dry-Run, and export full JSON backups.
