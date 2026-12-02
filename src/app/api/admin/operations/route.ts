import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { seoRedirectSchema, backupRestoreSchema } from "@/lib/validation/schemas";
import { sanitizeArticleHtml, stripHtmlToText, validateDestinationUrl } from "@/lib/security/sanitize";
import { writeAuditLog } from "@/lib/security/audit";
import { safeRevalidatePublic } from "@/lib/services/articles";
import { runPhase1Import } from "@/lib/services/import-phase1";
import { z } from "zod";

export async function GET(req: NextRequest) {
  try {
    const scope = new URL(req.url).searchParams.get("scope") || "summary";

    if (scope === "redirects") {
      await requireAuth(PERMISSIONS.SEO_MANAGE);
      const redirects = await prisma.seoRedirect.findMany({ orderBy: { createdAt: "desc" } });
      return NextResponse.json({ redirects });
    }

    if (scope === "legal") {
      await requireAuth(PERMISSIONS.LEGAL_MANAGE);
      const pages = await prisma.staticPage.findMany({ orderBy: { slug: "asc" } });
      return NextResponse.json({ pages });
    }

    if (scope === "submissions") {
      await requireAuth(PERMISSIONS.SUBMISSIONS_MANAGE);
      const [memberships, careers, contacts, newsletters] = await Promise.all([
        prisma.membershipApplication.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
        prisma.careerApplication.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
        prisma.contactSubmission.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
        prisma.newsletterSubscription.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
      ]);
      return NextResponse.json({ memberships, careers, contacts, newsletters });
    }

    if (scope === "settings") {
      await requireAuth(PERMISSIONS.SETTINGS_MANAGE);
      const [settings, socialProfiles] = await Promise.all([
        prisma.websiteSetting.findMany({ orderBy: { key: "asc" } }),
        prisma.socialProfile.findMany({ orderBy: { sortOrder: "asc" } }),
      ]);
      return NextResponse.json({ settings, socialProfiles });
    }

    if (scope === "audit") {
      await requireAuth(PERMISSIONS.AUDIT_VIEW);
      const logs = await prisma.auditLog.findMany({
        include: { actorUser: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      });
      return NextResponse.json({ logs });
    }

    if (scope === "backup") {
      await requireAuth(PERMISSIONS.BACKUP_MANAGE);
      const [importJobs, counts] = await Promise.all([
        prisma.importJob.findMany({ orderBy: { startedAt: "desc" }, take: 20 }),
        Promise.all([
          prisma.article.count(),
          prisma.category.count(),
          prisma.mediaAsset.count(),
          prisma.video.count(),
          prisma.adPlacement.count(),
          prisma.seoRedirect.count(),
        ]),
      ]);
      return NextResponse.json({
        importJobs,
        counts: {
          articles: counts[0],
          categories: counts[1],
          mediaAssets: counts[2],
          videos: counts[3],
          adPlacements: counts[4],
          seoRedirects: counts[5],
        },
      });
    }

    await requireAuth(PERMISSIONS.DASHBOARD_VIEW);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const scope = body?.scope;

    if (scope === "redirect") {
      const user = await requireAuth(PERMISSIONS.SEO_MANAGE);
      const parsed = seoRedirectSchema.parse(body);
      const redirect = await prisma.seoRedirect.upsert({
        where: { fromPath: parsed.fromPath },
        update: { toPath: parsed.toPath, statusCode: parsed.statusCode, isActive: parsed.isActive, notes: parsed.notes ?? null },
        create: parsed,
      });
      await writeAuditLog({ actorUserId: user.id, action: "seo.redirect_upsert", entityType: "SeoRedirect", entityId: redirect.id, details: parsed });
      return NextResponse.json({ redirect }, { status: 201 });
    }

    if (scope === "backup_export") {
      const user = await requireAuth(PERMISSIONS.BACKUP_MANAGE);
      const [articles, categories, regions, settings, socialProfiles, staticPages, seoRedirects] = await Promise.all([
        prisma.article.findMany(),
        prisma.category.findMany(),
        prisma.region.findMany(),
        prisma.websiteSetting.findMany(),
        prisma.socialProfile.findMany(),
        prisma.staticPage.findMany(),
        prisma.seoRedirect.findMany(),
      ]);
      await writeAuditLog({ actorUserId: user.id, action: "backup.export", entityType: "System", details: { articlesCount: articles.length } });
      return NextResponse.json({
        exportedAt: new Date().toISOString(),
        schemaVersion: "2.0.0",
        data: { articles, categories, regions, settings, socialProfiles, staticPages, seoRedirects },
      });
    }

    if (scope === "import_dry_run") {
      const user = await requireAuth(PERMISSIONS.BACKUP_MANAGE);
      const limit = body?.sampleLimit ? Number(body.sampleLimit) : 50;
      const report = await runPhase1Import({ mode: "DRY_RUN", sampleLimit: limit, createdById: user.id });
      await writeAuditLog({ actorUserId: user.id, action: "import.dry_run", entityType: "ImportJob", details: { sampleLimit: limit } });
      return NextResponse.json({ report });
    }

    if (scope === "backup_restore") {
      const user = await requireAuth(PERMISSIONS.BACKUP_MANAGE);
      const parsed = backupRestoreSchema.parse(body?.backup ?? body);
      const counts = {
        categories: 0,
        regions: 0,
        settings: 0,
        socialProfiles: 0,
        staticPages: 0,
        seoRedirects: 0,
        articles: 0,
        skippedArticles: 0,
      };

      await prisma.$transaction(
        async (tx) => {
          for (const cat of parsed.data.categories) {
            await tx.category.upsert({
              where: { slug: cat.slug },
              update: {
                name: cat.name,
                hindiName: cat.hindiName ?? null,
                description: cat.description ?? null,
                seoTitle: cat.seoTitle ?? null,
                seoDescription: cat.seoDescription ?? null,
                showInHeader: cat.showInHeader ?? false,
                showInFooter: cat.showInFooter ?? false,
                sortOrder: cat.sortOrder ?? 0,
                isActive: cat.isActive ?? true,
                legacyUrl: cat.legacyUrl ?? null,
              },
              create: {
                slug: cat.slug,
                name: cat.name,
                hindiName: cat.hindiName ?? null,
                description: cat.description ?? null,
                seoTitle: cat.seoTitle ?? null,
                seoDescription: cat.seoDescription ?? null,
                showInHeader: cat.showInHeader ?? false,
                showInFooter: cat.showInFooter ?? false,
                sortOrder: cat.sortOrder ?? 0,
                isActive: cat.isActive ?? true,
                legacyUrl: cat.legacyUrl ?? null,
              },
            });
            counts.categories += 1;
          }

          for (const reg of parsed.data.regions) {
            await tx.region.upsert({
              where: { slug: reg.slug },
              update: {
                name: reg.name,
                hindiName: reg.hindiName ?? null,
                type: reg.type ?? "STATE",
                showInNav: reg.showInNav ?? true,
                sortOrder: reg.sortOrder ?? 0,
                isActive: reg.isActive ?? true,
              },
              create: {
                slug: reg.slug,
                name: reg.name,
                hindiName: reg.hindiName ?? null,
                type: reg.type ?? "STATE",
                showInNav: reg.showInNav ?? true,
                sortOrder: reg.sortOrder ?? 0,
                isActive: reg.isActive ?? true,
              },
            });
            counts.regions += 1;
          }

          for (const st of parsed.data.settings) {
            await tx.websiteSetting.upsert({
              where: { key: st.key },
              update: {
                valueJson: JSON.parse(JSON.stringify(st.valueJson)),
                description: st.description ?? null,
              },
              create: {
                key: st.key,
                valueJson: JSON.parse(JSON.stringify(st.valueJson)),
                description: st.description ?? null,
              },
            });
            counts.settings += 1;
          }

          for (const sp of parsed.data.socialProfiles) {
            const urlCheck = validateDestinationUrl(sp.url);
            if (!urlCheck.ok || urlCheck.status !== "VALID") continue;
            await tx.socialProfile.upsert({
              where: { platform: sp.platform },
              update: {
                label: sp.label,
                handle: sp.handle ?? null,
                channelId: sp.channelId ?? null,
                url: urlCheck.normalized,
                sortOrder: sp.sortOrder ?? 0,
                isActive: sp.isActive ?? true,
              },
              create: {
                platform: sp.platform,
                label: sp.label,
                handle: sp.handle ?? null,
                channelId: sp.channelId ?? null,
                url: urlCheck.normalized,
                sortOrder: sp.sortOrder ?? 0,
                isActive: sp.isActive ?? true,
              },
            });
            counts.socialProfiles += 1;
          }

          for (const page of parsed.data.staticPages) {
            const cleanHtml = sanitizeArticleHtml(page.bodyHtml);
            await tx.staticPage.upsert({
              where: { slug: page.slug },
              update: {
                title: page.title,
                hindiTitle: page.hindiTitle ?? null,
                bodyHtml: cleanHtml,
                bodyText: stripHtmlToText(cleanHtml),
                seoTitle: page.seoTitle ?? null,
                seoDescription: page.seoDescription ?? null,
                lastUpdatedAt: new Date(),
              },
              create: {
                slug: page.slug,
                title: page.title,
                hindiTitle: page.hindiTitle ?? null,
                bodyHtml: cleanHtml,
                bodyText: stripHtmlToText(cleanHtml),
                seoTitle: page.seoTitle ?? null,
                seoDescription: page.seoDescription ?? null,
              },
            });
            counts.staticPages += 1;
          }

          for (const red of parsed.data.seoRedirects) {
            await tx.seoRedirect.upsert({
              where: { fromPath: red.fromPath },
              update: {
                toPath: red.toPath,
                statusCode: red.statusCode,
                isActive: red.isActive ?? true,
                notes: red.notes ?? null,
              },
              create: {
                fromPath: red.fromPath,
                toPath: red.toPath,
                statusCode: red.statusCode,
                isActive: red.isActive ?? true,
                notes: red.notes ?? null,
              },
            });
            counts.seoRedirects += 1;
          }

          if (parsed.data.articles.length > 0) {
            const validCatIds = new Set((await tx.category.findMany({ select: { id: true } })).map((c) => c.id));
            const validAuthorIds = new Set((await tx.author.findMany({ select: { id: true } })).map((a) => a.id));
            const validRegionIds = new Set((await tx.region.findMany({ select: { id: true } })).map((r) => r.id));
            const validMediaIds = new Set((await tx.mediaAsset.findMany({ select: { id: true } })).map((m) => m.id));

            for (const art of parsed.data.articles) {
              const existingArt = await tx.article.findUnique({ where: { slug: art.slug }, select: { id: true } });
              const cleanHtml = sanitizeArticleHtml(art.bodyHtml);
              if (existingArt) {
                await tx.article.update({
                  where: { id: existingArt.id },
                  data: {
                    headline: art.headline,
                    subheadline: art.subheadline ?? null,
                    summary: art.summary ?? null,
                    bodyHtml: cleanHtml,
                    bodyText: stripHtmlToText(cleanHtml),
                    status: art.status ?? "PUBLISHED",
                    isBreaking: art.isBreaking ?? false,
                    isFeatured: art.isFeatured ?? false,
                    isEditorsPick: art.isEditorsPick ?? false,
                  },
                });
                counts.articles += 1;
              } else if (art.categoryId && validCatIds.has(art.categoryId) && art.authorId && validAuthorIds.has(art.authorId)) {
                await tx.article.create({
                  data: {
                    slug: art.slug,
                    headline: art.headline,
                    subheadline: art.subheadline ?? null,
                    summary: art.summary ?? null,
                    bodyHtml: cleanHtml,
                    bodyText: stripHtmlToText(cleanHtml),
                    status: art.status ?? "PUBLISHED",
                    primaryLanguage: art.primaryLanguage ?? "HI",
                    categoryId: art.categoryId,
                    authorId: art.authorId,
                    regionId: art.regionId && validRegionIds.has(art.regionId) ? art.regionId : null,
                    featuredImageId: art.featuredImageId && validMediaIds.has(art.featuredImageId) ? art.featuredImageId : null,
                    isBreaking: art.isBreaking ?? false,
                    isFeatured: art.isFeatured ?? false,
                    isEditorsPick: art.isEditorsPick ?? false,
                    publishedAt: art.publishedAt ? new Date(art.publishedAt) : new Date(),
                  },
                });
                counts.articles += 1;
              } else {
                counts.skippedArticles += 1;
              }
            }
          }
        },
        { timeout: 60000 }
      );

      await prisma.importJob.create({
        data: {
          jobType: "backup_restore",
          mode: "EXECUTE",
          status: "COMPLETED",
          totalRecords:
            counts.categories +
            counts.regions +
            counts.settings +
            counts.socialProfiles +
            counts.staticPages +
            counts.seoRedirects +
            counts.articles,
          updatedCount:
            counts.categories +
            counts.regions +
            counts.settings +
            counts.socialProfiles +
            counts.staticPages +
            counts.seoRedirects +
            counts.articles,
          skippedCount: counts.skippedArticles,
          reportJson: counts,
          createdById: user.id,
          finishedAt: new Date(),
        },
      });
      await writeAuditLog({ actorUserId: user.id, action: "backup.restore", entityType: "System", details: counts });
      safeRevalidatePublic();
      return NextResponse.json({ restored: counts });
    }

    return NextResponse.json({ error: "Unsupported operation" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const scope = body?.scope;

    if (scope === "legal") {
      const user = await requireAuth(PERMISSIONS.LEGAL_MANAGE);
      const data = z
        .object({
          id: z.string().min(1),
          title: z.string().min(2).max(200),
          hindiTitle: z.string().max(200).optional().nullable(),
          bodyHtml: z.string().min(1),
          seoTitle: z.string().max(200).optional().nullable(),
          seoDescription: z.string().max(400).optional().nullable(),
        })
        .parse(body);
      const cleanHtml = sanitizeArticleHtml(data.bodyHtml);
      const page = await prisma.staticPage.update({
        where: { id: data.id },
        data: {
          title: data.title.trim(),
          hindiTitle: data.hindiTitle?.trim() || null,
          bodyHtml: cleanHtml,
          bodyText: stripHtmlToText(cleanHtml),
          seoTitle: data.seoTitle?.trim() || null,
          seoDescription: data.seoDescription?.trim() || null,
          lastUpdatedAt: new Date(),
        },
      });
      await writeAuditLog({ actorUserId: user.id, action: "legal.update", entityType: "StaticPage", entityId: page.id, details: { slug: page.slug } });
      safeRevalidatePublic();
      return NextResponse.json({ page });
    }

    if (scope === "social") {
      const user = await requireAuth(PERMISSIONS.SETTINGS_MANAGE);
      const data = z
        .object({
          id: z.string().min(1),
          url: z.string().min(5).max(400),
          handle: z.string().max(120).optional().nullable(),
          channelId: z.string().max(120).optional().nullable(),
          isActive: z.boolean().optional(),
        })
        .parse(body);
      const check = validateDestinationUrl(data.url);
      if (!check.ok || check.status !== "VALID") {
        return NextResponse.json({ error: "Valid https URL required for social profile" }, { status: 400 });
      }
      const profile = await prisma.socialProfile.update({
        where: { id: data.id },
        data: {
          url: check.normalized,
          ...(data.handle !== undefined ? { handle: data.handle } : {}),
          ...(data.channelId !== undefined ? { channelId: data.channelId } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        },
      });
      await writeAuditLog({ actorUserId: user.id, action: "social.update", entityType: "SocialProfile", entityId: profile.id, details: { platform: profile.platform } });
      safeRevalidatePublic();
      return NextResponse.json({ profile });
    }

    if (scope === "setting") {
      const user = await requireAuth(PERMISSIONS.SETTINGS_MANAGE);
      const data = z
        .object({
          key: z.string().min(2).max(100),
          valueJson: z.record(z.string(), z.unknown()),
        })
        .parse(body);
      const setting = await prisma.websiteSetting.upsert({
        where: { key: data.key },
        update: { valueJson: JSON.parse(JSON.stringify(data.valueJson)) },
        create: { key: data.key, valueJson: JSON.parse(JSON.stringify(data.valueJson)) },
      });
      await writeAuditLog({ actorUserId: user.id, action: "settings.update", entityType: "WebsiteSetting", entityId: data.key });
      safeRevalidatePublic();
      return NextResponse.json({ setting });
    }

    if (scope === "submission_status") {
      const user = await requireAuth(PERMISSIONS.SUBMISSIONS_MANAGE);
      const data = z
        .object({
          type: z.enum(["membership", "career", "contact"]),
          id: z.string().min(1),
          status: z.string().min(2).max(40),
          notes: z.string().max(500).optional().nullable(),
        })
        .parse(body);
      if (data.type === "membership") {
        await prisma.membershipApplication.update({ where: { id: data.id }, data: { status: data.status, reviewNotes: data.notes ?? null } });
      } else if (data.type === "career") {
        await prisma.careerApplication.update({ where: { id: data.id }, data: { status: data.status, reviewNotes: data.notes ?? null } });
      } else {
        await prisma.contactSubmission.update({ where: { id: data.id }, data: { status: data.status, adminNotes: data.notes ?? null } });
      }
      await writeAuditLog({ actorUserId: user.id, action: "submission.update", entityType: data.type, entityId: data.id, details: { status: data.status } });
      return NextResponse.json({ ok: true });
    }

    if (scope === "newsletter_status") {
      const user = await requireAuth(PERMISSIONS.SUBMISSIONS_MANAGE);
      const data = z
        .object({
          id: z.string().min(1),
          status: z.enum(["ACTIVE", "UNSUBSCRIBED"]),
        })
        .parse(body);
      await prisma.newsletterSubscription.update({
        where: { id: data.id },
        data: { status: data.status },
      });
      await writeAuditLog({ actorUserId: user.id, action: "newsletter.status", entityType: "NewsletterSubscription", entityId: data.id, details: { status: data.status } });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unsupported patch scope" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.SEO_MANAGE);
    const id = new URL(req.url).searchParams.get("redirectId");
    if (!id) return NextResponse.json({ error: "Missing redirectId" }, { status: 400 });
    await prisma.seoRedirect.delete({ where: { id } });
    await writeAuditLog({ actorUserId: user.id, action: "seo.redirect_delete", entityType: "SeoRedirect", entityId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
