import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { homepageSectionBlockSchema } from "@/lib/validation/schemas";
import { getPublishedHomepageData } from "@/lib/services/public-data";

export async function POST(req: NextRequest) {
  try {
    await requireAuth(PERMISSIONS.HOMEPAGE_EDIT);
    const body = await req.json();
    const rawSections = z.array(homepageSectionBlockSchema).min(1).max(30).parse(body?.sections);
    const sections = rawSections.map((s) => ({
      sectionKey: s.sectionKey,
      title: s.title,
      hindiTitle: s.hindiTitle ?? null,
      layoutVariant: s.layoutVariant,
      isEnabled: s.isEnabled,
      sortOrder: s.sortOrder,
      storyCount: s.storyCount,
      categorySlug: s.categorySlug ?? null,
      regionSlug: s.regionSlug ?? null,
      pinnedSlugs: s.pinnedSlugs ?? [],
      selectedSlugs: s.selectedSlugs ?? [],
      adSlotKey: s.adSlotKey ?? null,
    }));
    const previewData = await getPublishedHomepageData(sections);
    return NextResponse.json({ preview: previewData });
  } catch (err) {
    return handleApiError(err);
  }
}
