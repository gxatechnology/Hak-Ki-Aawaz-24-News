import { NextRequest, NextResponse } from "next/server";
import { DestinationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { adPlacementInputSchema } from "@/lib/validation/schemas";
import { validateDestinationUrl } from "@/lib/security/sanitize";
import { writeAuditLog } from "@/lib/security/audit";
import { safeRevalidatePublic } from "@/lib/services/articles";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth(PERMISSIONS.ADS_MANAGE);
    const [advertisers, campaigns, placements] = await Promise.all([
      prisma.advertiser.findMany({ orderBy: { createdAt: "desc" } }),
      prisma.adCampaign.findMany({
        include: { advertiser: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.adPlacement.findMany({
        include: {
          campaign: { include: { advertiser: true } },
          creativeMedia: true,
        },
        orderBy: [{ isActive: "desc" }, { priority: "desc" }, { createdAt: "desc" }],
      }),
    ]);
    return NextResponse.json({ advertisers, campaigns, placements });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.ADS_MANAGE);
    const body = await req.json();

    if (body?.entity === "advertiser") {
      const data = z
        .object({
          name: z.string().min(2).max(150),
          contactName: z.string().max(150).optional().nullable(),
          contactEmail: z.string().email().optional().or(z.literal("")),
          contactPhone: z.string().max(30).optional().nullable(),
          websiteUrl: z.string().max(300).optional().nullable(),
          notes: z.string().max(500).optional().nullable(),
        })
        .parse(body);

      if (data.websiteUrl) {
        const urlCheck = validateDestinationUrl(data.websiteUrl);
        if (!urlCheck.ok) {
          return NextResponse.json({ error: urlCheck.reason }, { status: 400 });
        }
      }

      const advertiser = await prisma.advertiser.create({
        data: {
          name: data.name.trim(),
          contactName: data.contactName?.trim() || null,
          contactEmail: data.contactEmail || null,
          contactPhone: data.contactPhone?.trim() || null,
          websiteUrl: data.websiteUrl?.trim() || null,
          notes: data.notes?.trim() || null,
        },
      });
      await writeAuditLog({
        actorUserId: user.id,
        action: "ads.advertiser_create",
        entityType: "Advertiser",
        entityId: advertiser.id,
        details: { name: advertiser.name },
      });
      return NextResponse.json({ advertiser }, { status: 201 });
    }

    if (body?.entity === "campaign") {
      const data = z
        .object({
          advertiserId: z.string().min(1),
          name: z.string().min(2).max(160),
          startsAt: z.string().datetime().optional().nullable(),
          endsAt: z.string().datetime().optional().nullable(),
          isActive: z.boolean().default(true),
        })
        .parse(body);

      const campaign = await prisma.adCampaign.create({
        data: {
          advertiserId: data.advertiserId,
          name: data.name.trim(),
          startsAt: data.startsAt ? new Date(data.startsAt) : null,
          endsAt: data.endsAt ? new Date(data.endsAt) : null,
          isActive: data.isActive,
        },
      });
      await writeAuditLog({
        actorUserId: user.id,
        action: "ads.campaign_create",
        entityType: "AdCampaign",
        entityId: campaign.id,
        details: { name: campaign.name },
      });
      return NextResponse.json({ campaign }, { status: 201 });
    }

    // Default: AdPlacement
    const parsed = adPlacementInputSchema.parse(body);
    let finalDest: string | null = null;
    let destStatus: DestinationStatus = DestinationStatus.PLACEHOLDER_FLAGGED;
    let canActivate = false;

    if (parsed.isNonClickable) {
      finalDest = null;
      destStatus = DestinationStatus.VALID;
      canActivate = true;
    } else {
      const urlCheck = validateDestinationUrl(parsed.destinationUrl, { allowRelative: true });
      if (!urlCheck.ok) {
        return NextResponse.json({ error: urlCheck.reason }, { status: 400 });
      }
      finalDest = urlCheck.normalized;
      destStatus =
        urlCheck.status === "VALID"
          ? DestinationStatus.VALID
          : DestinationStatus.PLACEHOLDER_FLAGGED;
      canActivate = urlCheck.status === "VALID";
    }

    const placement = await prisma.adPlacement.create({
      data: {
        campaignId: parsed.campaignId,
        slot: parsed.slot,
        title: parsed.title.trim(),
        creativeMediaId: parsed.creativeMediaId || null,
        creativeUrl: parsed.creativeUrl?.trim() || null,
        altText: parsed.altText?.trim() || null,
        destinationUrl: finalDest,
        destinationStatus: destStatus,
        desktopSize: parsed.desktopSize,
        mobileSize: parsed.mobileSize,
        priority: parsed.priority,
        isNonClickable: parsed.isNonClickable,
        isActive: canActivate ? parsed.isActive : false,
        startsAt: parsed.startsAt ? new Date(parsed.startsAt) : null,
        endsAt: parsed.endsAt ? new Date(parsed.endsAt) : null,
      },
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: "ads.placement_create",
      entityType: "AdPlacement",
      entityId: placement.id,
      details: {
        slot: placement.slot,
        destinationStatus: placement.destinationStatus,
        isNonClickable: placement.isNonClickable,
        isActive: placement.isActive,
      },
    });
    safeRevalidatePublic();
    return NextResponse.json({
      placement,
      warning: !canActivate
        ? "Placeholder destination flagged; placement saved as inactive until a valid URL is configured."
        : undefined,
    }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.ADS_MANAGE);
    const body = await req.json();
    const id = z.string().min(1).parse(body?.id);
    const existing = await prisma.adPlacement.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "Placement not found" }, { status: 404 });

    const nextNonClickable =
      body.isNonClickable !== undefined ? Boolean(body.isNonClickable) : existing.isNonClickable;

    let finalDest: string | null = existing.destinationUrl;
    let destStatus: DestinationStatus = existing.destinationStatus;
    let canActivate = false;

    if (nextNonClickable) {
      finalDest = null;
      destStatus = DestinationStatus.VALID;
      canActivate = true;
    } else {
      const nextDest = body.destinationUrl !== undefined ? body.destinationUrl : existing.destinationUrl;
      const urlCheck = validateDestinationUrl(nextDest, { allowRelative: true });
      if (!urlCheck.ok) {
        return NextResponse.json({ error: urlCheck.reason }, { status: 400 });
      }
      finalDest = urlCheck.normalized;
      destStatus =
        urlCheck.status === "VALID"
          ? DestinationStatus.VALID
          : DestinationStatus.PLACEHOLDER_FLAGGED;
      canActivate = urlCheck.status === "VALID";
    }

    const wantActive = body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive;
    const finalActive = canActivate ? wantActive : false;

    const updated = await prisma.adPlacement.update({
      where: { id },
      data: {
        ...(body.title ? { title: String(body.title).trim() } : {}),
        ...(body.slot ? { slot: body.slot } : {}),
        ...(body.campaignId ? { campaignId: String(body.campaignId) } : {}),
        ...(body.creativeMediaId !== undefined ? { creativeMediaId: body.creativeMediaId || null } : {}),
        ...(body.creativeUrl !== undefined ? { creativeUrl: body.creativeUrl ? String(body.creativeUrl).trim() : null } : {}),
        ...(body.altText !== undefined ? { altText: body.altText ? String(body.altText).trim() : null } : {}),
        ...(body.desktopSize ? { desktopSize: String(body.desktopSize) } : {}),
        ...(body.mobileSize ? { mobileSize: String(body.mobileSize) } : {}),
        ...(body.priority !== undefined ? { priority: Number(body.priority) } : {}),
        ...(body.startsAt !== undefined ? { startsAt: body.startsAt ? new Date(body.startsAt) : null } : {}),
        ...(body.endsAt !== undefined ? { endsAt: body.endsAt ? new Date(body.endsAt) : null } : {}),
        isNonClickable: nextNonClickable,
        destinationUrl: finalDest,
        destinationStatus: destStatus,
        isActive: finalActive,
      },
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: "ads.placement_update",
      entityType: "AdPlacement",
      entityId: id,
      details: {
        isActive: updated.isActive,
        isNonClickable: updated.isNonClickable,
        destinationStatus: updated.destinationStatus,
      },
    });
    safeRevalidatePublic();
    return NextResponse.json({
      placement: updated,
      warning:
        wantActive && !finalActive
          ? "Cannot activate an ad placement with a placeholder destination."
          : undefined,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await requireAuth(PERMISSIONS.ADS_MANAGE);
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
    await prisma.adPlacement.delete({ where: { id } });
    await writeAuditLog({
      actorUserId: user.id,
      action: "ads.placement_delete",
      entityType: "AdPlacement",
      entityId: id,
    });
    safeRevalidatePublic();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
