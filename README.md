# Hak Ki Aawaz 24 News — Digital News Portal & Custom CMS

An original, bilingual (Hindi + English) enterprise-style digital news portal and custom editorial CMS built with Next.js App Router, TypeScript (strict mode), Tailwind CSS, Prisma ORM, and PostgreSQL.

## Local Development Setup

### Prerequisites
- Node.js `v24+` (or `v20+`) and `npm`
- Local PostgreSQL (`npm run db:start` runs an isolated PostgreSQL 18 cluster on `127.0.0.1:5433`, or use `docker compose up -d`)

### Step-by-Step Quick Start

1. **Configure Environment**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with a strong random `AUTH_SESSION_SECRET` and local dev credentials. Never commit `.env`.

2. **Install Dependencies & Generate Prisma Client**
   ```bash
   npm install
   npx prisma generate
   ```

3. **Start Local Development PostgreSQL**
   ```bash
   npm run db:start
   ```
   *(Or `docker compose up -d` if using Docker.)*

4. **Run Database Migrations & Seed Representative Sample Data**
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   ```
   This seeds RBAC roles/permissions, local dev staff accounts, 43 categories, 60 representative Phase 01 articles, 28 videos, live stream config, social profiles, legal/static pages, breaking news, homepage layout v1, and legacy SEO redirects.

5. **Run Development or Production Preview**
   ```bash
   npm run dev        # Development server at http://localhost:3000
   # OR
   npm run build && npm run start
   ```

## Important Scripts

| Command | Purpose |
|---|---|
| `npm run db:start` | Starts isolated local UTF-8 PostgreSQL on port `5433` |
| `npm run db:migrate:dev` | Creates/applies Prisma migrations in local dev |
| `npm run db:seed` | Seeds roles, local dev accounts, and sample Phase 01 dataset |
| `npm run import:dry-run` | Validates Phase 01 import without mutating DB |
| `npm run typecheck` | Runs `tsc --noEmit` |
| `npm run test` | Runs Vitest unit tests |
| `npm run test:e2e` | Runs Playwright end-to-end tests |
| `npm run build` | Builds optimized Next.js production bundle |

## Phase 01 Preservation Guarantee

All Phase 01 extraction artifacts (`master_dataset.json`, `news_articles.json`, `media/`, `phase1_partial_dataset/`, `siteone_reports/`, etc.) remain untouched at the workspace root as an immutable reference.
