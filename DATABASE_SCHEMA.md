# Database Schema Documentation — Hak Ki Aawaz 24 News

**ORM:** Prisma (`prisma/schema.prisma`)  
**Engine:** PostgreSQL (UTF-8 encoding, `LC_COLLATE=C`, `LC_CTYPE=C` for Hindi Devanagari support)  
**Initial Migration:** `prisma/migrations/20261201111538_init/migration.sql`

## Entity Groups & Relationships

### 1. Authentication & RBAC
- **`Role`**: `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `REPORTER`, `AD_MANAGER`, `MEDIA_MANAGER`.
- **`Permission`** & **`RolePermission`**: Granular `module:action` codes (27 seeded permissions).
- **`User`**: Staff accounts with `passwordHash`, `isActive`, `roleId`, `lastLoginAt`.
- **`Session`**: Server-side session tracking (`tokenHash`, `expiresAt`, `revokedAt`) supporting instant logout/revocation.
- **`LoginAttempt`**: Rate-limit window tracking per email & IP (`attemptedAt`, `success`).

### 2. Editorial Taxonomy & Contributors
- **`Category`**: Self-referential (`parentId -> Category.id`), `slug`, `name`, `hindiName`, `showInHeader`, `showInFooter`, `sortOrder`, `legacyUrl`.
- **`Region`**: Hierarchical `COUNTRY | STATE | CITY | REGION` (`parentId -> Region.id`).
- **`Tag`** & **`ArticleTag`**: Many-to-many tagging.
- **`Author`** & **`Reporter`**: Editorial profiles linked optionally to `User` and `Region`.

### 3. Media & Articles
- **`MediaAsset`**: `storageKey` (unique), `publicUrl`, `originalUrl`, `mimeType`, `bytes`, `sha256`, `altText`, `caption`, `credit`, `role` (`MediaRole`).
- **`Article`**: `slug` (unique), `status` (`DRAFT | IN_REVIEW | APPROVED | SCHEDULED | PUBLISHED | ARCHIVED`), `primaryLanguage` (`HI | EN`), sanitized `bodyHtml`, `bodyText`, `featuredImageId`, `categoryId`, `regionId`, `authorId`, `reporterId`, flags (`isBreaking`, `isFeatured`, `isEditorsPick`), SEO/OG fields, `publishedAt`, `scheduledAt`. Indexed on `(status, publishedAt DESC)`, `(categoryId, status, publishedAt DESC)`, `(viewsCount DESC)`.
- **`ArticleTranslation`**: Linked `HI`/`EN` language variants (`@@unique([articleId, language])`).
- **`ArticleRevision`**: Immutable revision snapshots (`@@unique([articleId, revisionNo])`).
- **`ArticleGalleryImage`** & **`ArticleRelation`**: Multi-image galleries and manual related-story curation.

### 4. Breaking News & Homepage Builder
- **`BreakingNewsItem`**: Manual or article-linked (`articleId`), `priority`, `startsAt`, `expiresAt`, `isActive`.
- **`HomepageLayoutVersion`** & **`HomepageSection`**: Versioned `DRAFT | PUBLISHED | ARCHIVED` layouts with validated structured section blocks (`sectionKey`, `layoutVariant`, `sortOrder`, `storyCount`, `categorySlug`, `regionSlug`, `pinnedSlugs`, `selectedSlugs`, `adSlotKey`).

### 5. Advertisements
- **`Advertiser`** → **`AdCampaign`** → **`AdPlacement`**: Slot-based (`HEADER_TOP`, `HOMEPAGE_MAIN_TOP`, `HOMEPAGE_IN_FEED`, `HOMEPAGE_MID`, `SIDEBAR_UPPER`, `SIDEBAR_LOWER`, `ARTICLE_INLINE`, `CATEGORY_TOP`, `FOOTER_TOP`), `destinationStatus` (`VALID | PLACEHOLDER_FLAGGED | UNSAFE_REJECTED`), `impressionsCount`, `clicksCount`.

### 6. Video, Live TV, Social, Submissions & Operations
- **`Video`**: `youtubeVideoId` (unique), `formatType` (`VIDEO_REPORT | SHORT`), `isOfficialChannelVideo`.
- **`LiveStream`**: Distinguishes `isThirdParty` (e.g., Sansad TV) from official streams.
- **`SocialProfile`**: DB-managed official URLs & Channel IDs (`youtube`, `facebook`, `instagram`, `x`, `whatsapp`).
- **`StaticPage`**: Legal & informational pages (`/about`, `/contact`, `/privacy`, `/terms`, `/ads-policy`, `/advertise`, `/membership`, `/career`, `/certification`).
- **`MembershipApplication`**, **`CareerApplication`**, **`ContactSubmission`**, **`NewsletterSubscription`**: Public intake with masked Aadhaar/PAN refs (`aadhaarRef`, `panRef`).
- **`WebsiteSetting`**, **`SeoRedirect`**, **`AuditLog`**, **`ImportJob`**: System settings, 301/302 legacy redirects, redacted security audit trail, and dry-run/execute import jobs.
