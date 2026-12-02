# Technical Architecture — Hak Ki Aawaz 24 News (Phase 02)

## 1. System Overview

Hak Ki Aawaz 24 News is architected as a modular, server-rendered Next.js (`16.4.6`) App Router application backed by PostgreSQL (`18.1` local dev) via Prisma ORM (`6.19.3`), separating public delivery, CMS editorial workflows, security enforcement, and media storage into clean boundaries.

```
Browser / Search Crawlers
        │
        ▼
Next.js App Router (SSR + Route Handlers)
  ├── Public Portal Routes (/, /article/[slug], /category/[slug], /state, /city, /videos, /live, ...)
  ├── SEO & Feeds (/sitemap.xml, /news-sitemap.xml, /rss.xml, /robots.txt, SeoRedirect catch-all)
  ├── Protected CMS UI (/admin/* -> server layout session guard)
  └── REST API Layer (/api/auth/*, /api/admin/*, /api/public/*, /api/media/[...key])
        │
        ├── Security Layer (src/lib/security/*)
        │     ├── jose JWT + DB Session revocation
        │     ├── bcryptjs password hashing & DB LoginAttempt rate limiting
        │     ├── RBAC permission matrix (6 roles, 27 permission codes)
        │     ├── sanitize-html & URL scheme validation
        │     └── PII-redacted AuditLog writer
        ├── Domain Services (src/lib/services/*)
        │     ├── Editorial workflow & revisioning (articles.ts)
        │     ├── Public queries & layout resolution (public-data.ts)
        │     ├── Phase 01 Dry-Run / Sample Import Engine (import-phase1.ts)
        │     └── Legacy SEO redirect resolver (redirects.ts)
        ├── Storage Abstraction (src/lib/storage/index.ts)
        │     ├── LocalStorageDriver (.storage/media + read-only Phase 01 media/ fallback)
        │     └── S3StorageDriver (@aws-sdk/client-s3 for S3 / R2 / MinIO)
        └── YouTube Integration (src/lib/youtube/sync.ts)
              └── Official Data API v3 sync + graceful DB catalog fallback
```

## 2. Technology Stack (Verified Installed Versions)

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router, Turbopack) | `16.4.6` |
| UI Runtime | React & React DOM | `19.3.1` |
| Language | TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) | `5.8.3` |
| Styling | Tailwind CSS + `@tailwindcss/postcss` | `4.1.0` |
| Database & ORM | PostgreSQL + Prisma ORM | `18.1` (local) / `6.19.3` |
| Rich Text Editor | TipTap (`@tiptap/react`, `starter-kit`, `link`, `image`, `placeholder`) | `3.35.1` |
| Drag & Drop | `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` | `6.3.1` / `10.0.0` / `3.2.2` |
| Validation | Zod | `3.25.76` |
| Security | `bcryptjs`, `jose`, `sanitize-html` | `3.0.2` / `6.0.10` / `2.18.2` |
| Object Storage | `@aws-sdk/client-s3` + Local Driver | `3.900.0` |
| Testing | Vitest + Playwright Test | `4.1.12` / `1.65.1` |

## 3. Original Design System Decisions
- **Light-First Broadsheet Aesthetic:** Warm paper background (`#FAF9F6`), crisp white cards (`#FFFFFF`), deep ink (`#111317`), editorial crimson (`#B91C1C`), hairline borders (`#E4E2DC`), plus independently styled dark mode (`[data-theme="dark"]`).
- **Bilingual Typography:** `Noto Sans Devanagari` for Hindi headlines/UI, `Noto Serif Devanagari` for editorial leads, and `Plus Jakarta Sans` for Latin text and telemetry.
- **Zero Legacy Reuse:** Built from scratch without importing any CSS, templates, layout classes, or JavaScript from the legacy website.
