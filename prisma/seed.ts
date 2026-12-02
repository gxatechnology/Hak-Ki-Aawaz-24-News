import { PrismaClient, RoleCode } from "@prisma/client";
import { hashPassword } from "../src/lib/security/password";
import { PERMISSIONS, ROLE_PERMISSION_MATRIX } from "../src/lib/security/rbac";
import { DEFAULT_HOMEPAGE_SECTIONS } from "../src/lib/services/homepage-defaults";
import { runPhase1Import } from "../src/lib/services/import-phase1";

const prisma = new PrismaClient();

async function main() {
  console.log("[seed] Seeding RBAC permissions and roles...");

  for (const code of Object.values(PERMISSIONS)) {
    const [mod] = code.split(":");
    await prisma.permission.upsert({
      where: { code },
      update: { module: mod ?? "general" },
      create: {
        code,
        module: mod ?? "general",
        description: `Permission for ${code}`,
      },
    });
  }

  const allPermissions = await prisma.permission.findMany();
  const permByCode = new Map(allPermissions.map((p) => [p.code, p.id]));

  const roleDescriptions: Record<RoleCode, { name: string; description: string }> = {
    SUPER_ADMIN: { name: "Super Admin", description: "Full system, security, RBAC, and backup control" },
    ADMIN: { name: "Admin", description: "Full editorial, operations, settings, and user administration" },
    EDITOR: { name: "Editor", description: "Editorial review, publishing, breaking news, and homepage builder" },
    REPORTER: { name: "Reporter", description: "Drafting and submitting stories with own-draft editing" },
    AD_MANAGER: { name: "Advertisement Manager", description: "Commercial advertisers, campaigns, and ad placements" },
    MEDIA_MANAGER: { name: "Media Manager", description: "Media library, uploads, and official video catalog" },
  };

  const roleIds = new Map<RoleCode, string>();
  for (const roleCode of Object.keys(roleDescriptions) as RoleCode[]) {
    const meta = roleDescriptions[roleCode];
    const role = await prisma.role.upsert({
      where: { code: roleCode },
      update: meta,
      create: { code: roleCode, ...meta },
    });
    roleIds.set(roleCode, role.id);

    const allowed = ROLE_PERMISSION_MATRIX[roleCode];
    for (const permCode of allowed) {
      const permId = permByCode.get(permCode);
      if (!permId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
        update: {},
        create: { roleId: role.id, permissionId: permId },
      });
    }
  }

  // Local development users (explicitly blocked in production unless ALLOW_DEV_SEED=true)
  const isProdNode = process.env.NODE_ENV === "production" && process.env.ALLOW_DEV_SEED !== "true";
  const devAdminEmail = process.env.DEV_SUPER_ADMIN_EMAIL || "admin@local.hakkiaawaz.test";
  const devAdminPass = process.env.DEV_SUPER_ADMIN_PASSWORD || "HkaLocalDev!2026#";

  let superAdminId: string | undefined;
  if (isProdNode) {
    console.warn("[seed] Skipping local dev user creation because NODE_ENV=production.");
  } else {
    const devUsers: Array<{ email: string; name: string; role: RoleCode; password: string }> = [
      { email: devAdminEmail, name: "Super Admin (Local Dev)", role: RoleCode.SUPER_ADMIN, password: devAdminPass },
      { email: "editor@local.hakkiaawaz.test", name: "Chief Editor (Local Dev)", role: RoleCode.EDITOR, password: devAdminPass },
      { email: "reporter@local.hakkiaawaz.test", name: "Field Reporter (Local Dev)", role: RoleCode.REPORTER, password: devAdminPass },
      { email: "ads@local.hakkiaawaz.test", name: "Ad Manager (Local Dev)", role: RoleCode.AD_MANAGER, password: devAdminPass },
      { email: "media@local.hakkiaawaz.test", name: "Media Manager (Local Dev)", role: RoleCode.MEDIA_MANAGER, password: devAdminPass },
    ];

    for (const u of devUsers) {
      const passwordHash = await hashPassword(u.password);
      const created = await prisma.user.upsert({
        where: { email: u.email },
        update: { name: u.name, roleId: roleIds.get(u.role)!, isActive: true },
        create: {
          email: u.email,
          name: u.name,
          passwordHash,
          roleId: roleIds.get(u.role)!,
          isActive: true,
        },
      });
      if (u.role === RoleCode.SUPER_ADMIN) {
        superAdminId = created.id;
      }
    }
  }

  // Default Website Settings
  const defaultSettings: Array<{ key: string; valueJson: object; description: string }> = [
    {
      key: "site_identity",
      valueJson: {
        name: "Hak Ki Aawaz 24 News",
        hindiName: "हक की आवाज़ 24 न्यूज़",
        tagline: "उठाएंगे जनता की आवाज",
        phone: "+91 98714 91733",
        email: "hakkiaawaznews24@gmail.com",
        copyright: "© 2026 Hak Ki Aawaz 24 News. सर्वाधिकार सुरक्षित।",
      },
      description: "Core bilingual site identity and public newsroom contact info",
    },
    {
      key: "breaking_ticker_config",
      valueJson: {
        enabled: true,
        speedSeconds: 32,
        pauseOnHover: true,
        labelHindi: "ब्रेकिंग न्यूज़",
        labelEnglish: "BREAKING",
      },
      description: "Breaking news ticker display & animation configuration",
    },
    {
      key: "youtube_integration",
      valueJson: {
        channelHandle: "@hakkiaawaz24news",
        channelId: "UCEgs_hR5x1HDKFQwrHwQCEw",
        autoSyncEnabled: false,
      },
      description: "Official YouTube channel metadata for API sync",
    },
    {
      key: "reach_metrics",
      valueJson: {
        monthlyPageViews: "1,75,413",
        youtubeViews: "12.8 लाख+",
        youtubeVideosCount: "1,568",
      },
      description: "Published editorial reach figures",
    },
  ];

  for (const s of defaultSettings) {
    await prisma.websiteSetting.upsert({
      where: { key: s.key },
      update: { valueJson: s.valueJson, description: s.description },
      create: s,
    });
  }

  // Run representative sample import (60 articles + all 43 categories + 28 videos + ads + legal pages)
  console.log("[seed] Importing representative Phase 01 sample dataset (60 articles + all taxonomy/videos/ads/pages)...");
  const importReport = await runPhase1Import({
    mode: "EXECUTE",
    sampleLimit: 60,
    createdById: superAdminId,
  });
  console.log("[seed] Import report:", JSON.stringify(importReport.articles), JSON.stringify(importReport.categories));

  // Seed Breaking News items linked to top imported articles
  const existingBreaking = await prisma.breakingNewsItem.count();
  if (existingBreaking === 0) {
    const topArticles = await prisma.article.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { publishedAt: "desc" },
      take: 5,
    });
    for (let i = 0; i < topArticles.length; i++) {
      const art = topArticles[i]!;
      await prisma.breakingNewsItem.create({
        data: {
          headline: art.headline,
          articleId: art.id,
          priority: 100 - i * 10,
          isActive: true,
        },
      });
    }
  }

  // Seed Published Homepage Layout Version 1
  const existingLayout = await prisma.homepageLayoutVersion.count();
  if (existingLayout === 0) {
    const v1 = await prisma.homepageLayoutVersion.create({
      data: {
        versionNo: 1,
        label: "Initial Editorial Layout v1",
        status: "PUBLISHED",
        publishedAt: new Date(),
        configJson: JSON.parse(JSON.stringify(DEFAULT_HOMEPAGE_SECTIONS)),
      },
    });
    for (const sec of DEFAULT_HOMEPAGE_SECTIONS) {
      await prisma.homepageSection.create({
        data: {
          layoutVersionId: v1.id,
          sectionKey: sec.sectionKey,
          title: sec.title,
          hindiTitle: sec.hindiTitle,
          layoutVariant: sec.layoutVariant,
          isEnabled: sec.isEnabled,
          sortOrder: sec.sortOrder,
          storyCount: sec.storyCount,
          categorySlug: sec.categorySlug,
          regionSlug: sec.regionSlug,
          pinnedSlugs: sec.pinnedSlugs,
          selectedSlugs: sec.selectedSlugs,
          adSlotKey: sec.adSlotKey,
        },
      });
    }
  }

  // Seed Legacy SEO Redirects (preserving legacy slug compatibility & typo alias)
  const sampleRedirects = [
    {
      fromPath: "/category/uttar-pradesh",
      toPath: "/category/utter-pardesh",
      statusCode: 301,
      notes: "Maps clean Uttar Pradesh spelling to existing indexed category slug",
    },
    {
      fromPath: "/home",
      toPath: "/",
      statusCode: 301,
      notes: "Legacy home alias",
    },
    {
      fromPath: "/news",
      toPath: "/latest",
      statusCode: 301,
      notes: "Legacy news archive alias to latest news",
    },
  ];
  for (const r of sampleRedirects) {
    await prisma.seoRedirect.upsert({
      where: { fromPath: r.fromPath },
      update: r,
      create: r,
    });
  }

  console.log("[seed] Completed successfully!");
}

main()
  .catch((e) => {
    console.error("[seed] Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
