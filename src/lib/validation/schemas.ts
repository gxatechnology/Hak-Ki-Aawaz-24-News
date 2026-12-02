import { z } from "zod";
import { ArticleStatus, LanguageCode, AdSlotType, VideoFormatType } from "@prisma/client";

export const loginSchema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(6).max(200),
});

export const articleInputSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(200)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens"),
  status: z.nativeEnum(ArticleStatus).default(ArticleStatus.DRAFT),
  primaryLanguage: z.nativeEnum(LanguageCode).default(LanguageCode.HI),
  headline: z.string().min(3).max(400),
  subheadline: z.string().max(500).optional().nullable(),
  summary: z.string().max(2000).optional().nullable(),
  bodyHtml: z.string().min(1),
  featuredImageId: z.string().optional().nullable(),
  imageCaption: z.string().max(400).optional().nullable(),
  imageCredit: z.string().max(200).optional().nullable(),
  videoEmbedUrl: z.string().max(500).optional().nullable(),
  categoryId: z.string().min(1),
  regionId: z.string().optional().nullable(),
  authorId: z.string().min(1),
  reporterId: z.string().optional().nullable(),
  tagIds: z.array(z.string()).optional(),
  relatedArticleIds: z.array(z.string()).optional(),
  isBreaking: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  isEditorsPick: z.boolean().default(false),
  seoTitle: z.string().max(250).optional().nullable(),
  seoDescription: z.string().max(500).optional().nullable(),
  seoKeywords: z.string().max(500).optional().nullable(),
  canonicalUrl: z.string().max(500).optional().nullable(),
  ogTitle: z.string().max(250).optional().nullable(),
  ogDescription: z.string().max(500).optional().nullable(),
  ogImageUrl: z.string().max(500).optional().nullable(),
  scheduledAt: z.string().datetime().optional().nullable(),
  translationEn: z
    .object({
      headline: z.string().min(3).max(400),
      subheadline: z.string().max(500).optional().nullable(),
      summary: z.string().max(2000).optional().nullable(),
      bodyHtml: z.string().min(1),
      seoTitle: z.string().max(250).optional().nullable(),
      seoDescription: z.string().max(500).optional().nullable(),
    })
    .optional()
    .nullable(),
});

export const categorySchema = z.object({
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(120),
  hindiName: z.string().max(120).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  seoTitle: z.string().max(200).optional().nullable(),
  seoDescription: z.string().max(400).optional().nullable(),
  parentId: z.string().optional().nullable(),
  showInHeader: z.boolean().default(false),
  showInFooter: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const breakingNewsSchema = z.object({
  headline: z.string().min(3).max(300),
  articleId: z.string().optional().nullable(),
  customUrl: z.string().max(500).optional().nullable(),
  priority: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
  startsAt: z.string().datetime().optional().nullable(),
  expiresAt: z.string().datetime().optional().nullable(),
});

export const homepageSectionBlockSchema = z.object({
  sectionKey: z.string().min(2).max(80),
  title: z.string().min(1).max(160),
  hindiTitle: z.string().max(160).optional().nullable(),
  layoutVariant: z.enum([
    "hero-split",
    "grid-3",
    "grid-4",
    "list-compact",
    "video-shelf",
    "live-tv-split",
    "ad-banner",
    "newsletter-cta",
    "regional-tabs",
  ]),
  isEnabled: z.boolean().default(true),
  sortOrder: z.number().int().min(0),
  storyCount: z.number().int().min(1).max(24).default(6),
  categorySlug: z.string().max(120).optional().nullable(),
  regionSlug: z.string().max(120).optional().nullable(),
  pinnedSlugs: z.array(z.string()).max(12).optional().default([]),
  selectedSlugs: z.array(z.string()).max(24).optional().default([]),
  adSlotKey: z.string().max(80).optional().nullable(),
});

export const homepageBuilderPayloadSchema = z.object({
  label: z.string().min(2).max(120).default("Custom Layout"),
  action: z.enum(["save_draft", "publish"]).default("save_draft"),
  sections: z.array(homepageSectionBlockSchema).min(1).max(30),
});

export const adPlacementInputSchema = z.object({
  campaignId: z.string().min(1),
  slot: z.nativeEnum(AdSlotType),
  title: z.string().min(2).max(160),
  creativeMediaId: z.string().optional().nullable(),
  creativeUrl: z.string().max(500).optional().nullable(),
  altText: z.string().max(200).optional().nullable(),
  destinationUrl: z.string().max(500).optional().nullable(),
  desktopSize: z.string().max(40).default("728x90"),
  mobileSize: z.string().max(40).default("320x100"),
  priority: z.number().int().min(0).default(0),
  isNonClickable: z.boolean().default(false),
  isActive: z.boolean().default(false),
  startsAt: z.string().datetime().optional().nullable(),
  endsAt: z.string().datetime().optional().nullable(),
});

export const videoInputSchema = z.object({
  youtubeUrlOrId: z.string().min(5).max(300),
  title: z.string().min(2).max(300),
  description: z.string().max(2000).optional().nullable(),
  duration: z.string().max(20).optional().nullable(),
  playlistId: z.string().max(100).optional().nullable(),
  formatType: z.nativeEnum(VideoFormatType).default(VideoFormatType.VIDEO_REPORT),
  isOfficialChannelVideo: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const liveStreamInputSchema = z.object({
  title: z.string().min(2).max(200),
  channelName: z.string().min(2).max(120),
  youtubeUrlOrId: z.string().min(5).max(300),
  isThirdParty: z.boolean().default(true),
  isActive: z.boolean().default(true),
  priority: z.number().int().min(0).default(0),
});

export const contactSubmissionSchema = z.object({
  name: z.string().min(2).max(120),
  topic: z.enum(["News tip", "Advertising", "Correction or complaint", "Membership", "Other"]),
  mobile: z.string().max(20).optional().nullable(),
  email: z.string().email().max(200).optional().or(z.literal("")),
  message: z.string().min(5).max(3000),
});

export const membershipApplicationSchema = z.object({
  fullName: z.string().min(2).max(150),
  guardianName: z.string().max(150).optional().nullable(),
  mobile: z.string().min(10).max(20),
  email: z.string().email().max(200),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  pincode: z.string().regex(/^\d{6}$/, "Valid 6-digit PIN code required"),
  occupation: z.string().max(120).optional().nullable(),
  address: z.string().min(5).max(500),
  contribution: z.string().max(500).optional().nullable(),
  aadhaarNumber: z.string().regex(/^\d{12}$/, "12-digit Aadhaar number required"),
  panNumber: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Valid 10-char PAN required"),
  acceptedTerms: z.literal(true),
});

export const careerApplicationSchema = z.object({
  fullName: z.string().min(2).max(150),
  mobile: z.string().min(10).max(20),
  email: z.string().email().max(200),
  city: z.string().min(2).max(100),
  position: z.string().min(2).max(120),
  experience: z.string().max(120).optional().nullable(),
  portfolioUrl: z.string().max(300).optional().nullable(),
  about: z.string().max(2000).optional().nullable(),
});

export const newsletterSchema = z.object({
  email: z.string().email().max(200),
});

export const seoRedirectSchema = z.object({
  fromPath: z.string().min(1).max(300).startsWith("/"),
  toPath: z.string().min(1).max(300).startsWith("/"),
  statusCode: z.number().int().refine((v) => [301, 302, 410].includes(v), "Must be 301, 302, or 410"),
  isActive: z.boolean().default(true),
  notes: z.string().max(300).optional().nullable(),
});

export const backupRestoreSchema = z.object({
  exportedAt: z.string().optional(),
  schemaVersion: z.string().optional(),
  data: z.object({
    categories: z
      .array(
        z.object({
          slug: z.string().min(1).max(120),
          name: z.string().min(1).max(120),
          hindiName: z.string().max(120).optional().nullable(),
          description: z.string().max(500).optional().nullable(),
          seoTitle: z.string().max(200).optional().nullable(),
          seoDescription: z.string().max(400).optional().nullable(),
          showInHeader: z.boolean().optional(),
          showInFooter: z.boolean().optional(),
          sortOrder: z.number().int().optional(),
          isActive: z.boolean().optional(),
          legacyUrl: z.string().max(500).optional().nullable(),
        })
      )
      .optional()
      .default([]),
    regions: z
      .array(
        z.object({
          slug: z.string().min(1).max(120),
          name: z.string().min(1).max(120),
          hindiName: z.string().max(120).optional().nullable(),
          type: z.enum(["COUNTRY", "STATE", "CITY", "REGION"]).optional(),
          showInNav: z.boolean().optional(),
          sortOrder: z.number().int().optional(),
          isActive: z.boolean().optional(),
        })
      )
      .optional()
      .default([]),
    settings: z
      .array(
        z.object({
          key: z.string().min(1).max(100),
          valueJson: z.unknown(),
          description: z.string().max(500).optional().nullable(),
        })
      )
      .optional()
      .default([]),
    socialProfiles: z
      .array(
        z.object({
          platform: z.string().min(1).max(60),
          label: z.string().min(1).max(120),
          handle: z.string().max(120).optional().nullable(),
          channelId: z.string().max(120).optional().nullable(),
          url: z.string().min(5).max(500),
          sortOrder: z.number().int().optional(),
          isActive: z.boolean().optional(),
        })
      )
      .optional()
      .default([]),
    staticPages: z
      .array(
        z.object({
          slug: z.string().min(1).max(120),
          title: z.string().min(1).max(200),
          hindiTitle: z.string().max(200).optional().nullable(),
          bodyHtml: z.string().min(1),
          seoTitle: z.string().max(200).optional().nullable(),
          seoDescription: z.string().max(400).optional().nullable(),
        })
      )
      .optional()
      .default([]),
    seoRedirects: z
      .array(
        z.object({
          fromPath: z.string().min(1).max(300).startsWith("/"),
          toPath: z.string().min(1).max(300).startsWith("/"),
          statusCode: z.number().int().refine((v) => [301, 302, 410].includes(v)),
          isActive: z.boolean().optional(),
          notes: z.string().max(300).optional().nullable(),
        })
      )
      .optional()
      .default([]),
    articles: z
      .array(
        z.object({
          slug: z.string().min(1).max(220),
          headline: z.string().min(2).max(320),
          subheadline: z.string().max(400).optional().nullable(),
          summary: z.string().max(800).optional().nullable(),
          bodyHtml: z.string().min(1),
          status: z.enum(["DRAFT", "IN_REVIEW", "APPROVED", "SCHEDULED", "PUBLISHED", "ARCHIVED"]).optional(),
          primaryLanguage: z.enum(["HI", "EN"]).optional(),
          categoryId: z.string().min(1).optional(),
          authorId: z.string().min(1).optional(),
          regionId: z.string().optional().nullable(),
          featuredImageId: z.string().optional().nullable(),
          isBreaking: z.boolean().optional(),
          isFeatured: z.boolean().optional(),
          isEditorsPick: z.boolean().optional(),
          publishedAt: z.string().optional().nullable(),
        })
      )
      .optional()
      .default([]),
  }),
});
