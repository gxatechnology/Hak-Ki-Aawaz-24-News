# API Documentation — Hak Ki Aawaz 24 News

All API inputs are validated with Zod (`src/lib/validation/schemas.ts`). Admin endpoints require a valid signed session cookie (`hka_session`) and enforce RBAC permissions via `requireAuth(PERMISSIONS.*)` (`401` unauthenticated, `403` insufficient permission).

## 1. Public & Health Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/health` | Verifies Next.js server & PostgreSQL connectivity (`SELECT 1`). |
| `GET` | `/api/media/[...key]` | Streams media assets from `LocalStorageDriver` or `S3StorageDriver` with `nosniff`. |
| `GET` | `/api/public/search?q=&category=&region=&page=` | Paginated search across `PUBLISHED` articles. |
| `POST` | `/api/public/submissions` | Handles `formType`: `"contact"`, `"membership"` (masks Aadhaar/PAN), `"career"`, `"newsletter"`, and `"ad_track"` (`impression` \| `click`). |

## 2. Authentication Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/auth/login` | Authenticates email/password with `bcryptjs`, checks 15-min rate limit (`LoginAttempt`), issues DB-backed `Session` + HTTP-only JWT cookie. |
| `POST` | `/api/auth/logout` | Revokes active DB `Session` (`revokedAt`) and clears cookie. |
| `GET` | `/api/auth/me` | Returns authenticated user profile & permissions (`401` if not logged in). |

## 3. Protected CMS Admin Endpoints (`/api/admin/*`)

| Endpoint | Methods | Required Permission | Notes |
|---|---|---|---|
| `/api/admin/dashboard` | `GET` | `dashboard:view` | Editorial, ad, media, and submission counts + recent audit logs. |
| `/api/admin/articles` | `GET`, `POST` | `articles:read`, `articles:create` | Sanitizes `bodyHtml`, forces `IN_REVIEW` if reporter lacks `articles:publish`, creates `ArticleRevision` v1. |
| `/api/admin/articles/[id]` | `GET`, `PATCH`, `DELETE` | `articles:read`, `articles:edit_own`/`any`, `articles:delete` | Enforces workflow state transitions (`canTransitionStatus`), records revision, revalidates public caches. |
| `/api/admin/breaking` | `GET`, `POST`, `PATCH`, `DELETE` | `breaking:manage` | CRUD for breaking ticker items + `type: "ticker_config"` updates. |
| `/api/admin/homepage` | `GET`, `POST` | `homepage:edit` (+ `homepage:publish` for publish/restore) | Versioned structured homepage sections (`save_draft`, `publish`, `restore`). |
| `/api/admin/taxonomy` | `GET`, `POST`, `DELETE` | `articles:read`, `taxonomy:manage`, `authors:manage` | CRUD for Categories, Regions, Tags, Authors, Reporters. |
| `/api/admin/media` | `GET`, `POST`, `DELETE` | `media:upload`, `media:manage` | Multipart upload with MIME whitelist, magic-byte check, 10MB cap, SHA-256 hashing. |
| `/api/admin/ads` | `GET`, `POST`, `PATCH`, `DELETE` | `ads:manage` | Advertisers, Campaigns, Placements CRUD; blocks unsafe schemes and prevents activation of `#` / `example.com`. |
| `/api/admin/videos` | `GET`, `POST`, `PATCH`, `DELETE` | `videos:manage` | Official video CRUD + `action: "sync_youtube"` with graceful fallback. |
| `/api/admin/livetv` | `GET`, `POST`, `PATCH`, `DELETE` | `livetv:manage` | Live stream management with `isThirdParty` attribution flag. |
| `/api/admin/users` | `GET`, `POST`, `PATCH` | `users:manage` | Staff account management & role assignment (`SUPER_ADMIN` guard). |
| `/api/admin/operations` | `GET`, `POST`, `PATCH`, `DELETE` | `seo:manage` / `legal:manage` / `submissions:manage` / `settings:manage` / `audit:view` / `backup:manage` | Unified operations endpoint by `scope` (`redirects`, `legal`, `submissions`, `settings`, `audit`, `backup`, `import_dry_run`, `backup_export`). |
