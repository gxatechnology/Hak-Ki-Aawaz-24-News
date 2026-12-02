# AGENTS.md — Workspace Engineering & Safety Rules

## Project Context
- **Repository:** Hak Ki Aawaz 24 News (`https://hakkiaawaz.in/`)
- **Current Stage:** Phase 02 completed (Portal + Custom CMS on local dev PostgreSQL). Phase 03 production migration requires explicit user authorization.

## Non-Negotiable Constraints
1. **Immutable Phase 01 Reference:** Never modify or delete `master_dataset.json`, `news_articles.json`, `news_articles.csv`, `categories.json`, `social_media_links.json`, `business_information.json`, `advertisements.json`, `legal_pages.json`, `media_manifest.csv`, `old_url_registry.csv`, `all_urls.csv`, `missing_data_report.md`, `final_audit_report.md`, `media/`, `phase1_partial_dataset/`, or `siteone_reports/`.
2. **No Legacy Code/Design Copying:** All UI, CSS, layout, and CMS components must remain original. Retain only authorized brand name, logos (`public/icon.png`, `public/brand/og-image.png`, etc.), and factual business identity.
3. **Database Isolation:** Never connect to or modify any external/production Supabase or live server database during local development. Always target local `DATABASE_URL`.
4. **Security Boundaries:**
   - Never hardcode production secrets or default passwords.
   - Always sanitize rich-text HTML server-side via `sanitizeArticleHtml()` before persistence.
   - Always enforce `requireAuth(PERMISSIONS.*)` on every `/api/admin/*` route.
   - Never activate ad placements with `#`, `example.com`, or unsafe URL schemes.
5. **Verification Discipline:** Run `npm run typecheck`, `npm run test`, `npm run build`, and `npm run test:e2e` before reporting completion.
