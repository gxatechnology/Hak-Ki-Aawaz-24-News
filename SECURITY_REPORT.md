# Security Implementation Report — Hak Ki Aawaz 24 News

## 1. Authentication & Session Management
- **Password Hashing:** `bcryptjs` with cost factor `12` (`src/lib/security/password.ts`). No plain-text passwords or default production credentials exist in code.
- **Database-Backed Sessions:** Logins create a server-side `Session` record (storing SHA-256 hash of a 32-byte random token) paired with an HS256-signed `jose` JWT inside an `HttpOnly`, `SameSite=Lax` cookie (`Secure` enabled automatically on HTTPS production URLs).
- **Immediate Revocation:** Logout sets `revokedAt` on the database `Session` row and deletes the cookie. Suspended users (`isActive = false`) are rejected immediately even with an unexpired token.
- **Login Rate Limiting:** `LoginAttempt` tracks failed attempts per email and per IP; after **5 failed attempts within 15 minutes**, login returns HTTP `429`.

## 2. Role-Based Access Control (RBAC)
- 6 hierarchical roles (`SUPER_ADMIN`, `ADMIN`, `EDITOR`, `REPORTER`, `AD_MANAGER`, `MEDIA_MANAGER`) mapped to 27 granular permission codes in `RolePermission`.
- Enforced server-side at every `/api/admin/*` route via `requireAuth(PERMISSIONS.*)` and inside domain rules:
  - `REPORTER` cannot self-publish (`POST /api/admin/articles` downgrades `PUBLISHED`/`APPROVED` attempts to `IN_REVIEW`) and cannot edit other authors' articles (`403`).
  - Only `SUPER_ADMIN` can create or promote `SUPER_ADMIN` accounts (`403`).

## 3. Input Validation, XSS, SQLi & Path Traversal Protection
- **SQL Injection Protection:** All database queries use Prisma parameterized queries (no raw string-interpolated SQL).
- **Server-Side XSS Sanitization:** Every article body and legal page HTML payload passes through `sanitizeArticleHtml()` (`sanitize-html`) stripping `<script>`, `on*` attributes, `javascript:` URLs, and restricting `<iframe>` strictly to whitelisted YouTube/Vimeo embed hosts.
- **Safe Ad & Link URLs:** `validateDestinationUrl()` rejects `javascript:`, `data:`, `vbscript:`, and `file:` schemes (`UNSAFE_REJECTED`), and flags `#` / `example.com` as `PLACEHOLDER_FLAGGED` (`isActive = false`).
- **Secure Media Uploads:** `validateUploadBuffer()` verifies allowed MIME types, checks binary magic bytes (PNG, JPEG, WEBP, PDF), caps uploads at `10 MB`, and `sanitizeStorageKey()` prevents `..` path traversal.

## 4. PII Redaction & Audit Logging
- **Masked Government IDs:** Membership applications mask Aadhaar (`********9012`) and PAN (`******234F`) via `maskIdNumber()` before storage; raw unmasked numbers are never persisted in `MembershipApplication`.
- **Audit Trail:** All mutations write redacted events to `AuditLog` (`redactSensitiveData()` strips `password`, `token`, `secret`, `aadhaar`, `pan`, `cookie`).
- **HTTP Security Headers:** Configured in `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`).

## 5. Remaining Security Hardening Notes for Production (Phase 03)
- Configure edge/CDN rate limiting (Cloudflare WAF) on `/api/public/submissions` in addition to application validation.
- Store `AUTH_SESSION_SECRET` and S3/R2 credentials in the deployment secret manager rather than `.env` files on disk.
- Enable PostgreSQL SSL (`?sslmode=require`) for managed production database connections.
