import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError } from "@/lib/http/api-response";
import {
  careerApplicationSchema,
  contactSubmissionSchema,
  membershipApplicationSchema,
  newsletterSchema,
} from "@/lib/validation/schemas";
import { maskIdNumber } from "@/lib/security/audit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const formType = body?.formType;

    if (formType === "contact") {
      const parsed = contactSubmissionSchema.parse(body);
      const created = await prisma.contactSubmission.create({
        data: {
          name: parsed.name.trim(),
          topic: parsed.topic,
          mobile: parsed.mobile?.trim() || null,
          email: parsed.email?.trim() || null,
          message: parsed.message.trim(),
        },
      });
      return NextResponse.json({ id: created.id, message: "आपका संदेश सफलतापूर्वक प्राप्त हो गया है।" }, { status: 201 });
    }

    if (formType === "membership") {
      const parsed = membershipApplicationSchema.parse(body);
      const created = await prisma.membershipApplication.create({
        data: {
          fullName: parsed.fullName.trim(),
          guardianName: parsed.guardianName?.trim() || null,
          mobile: parsed.mobile.trim(),
          email: parsed.email.trim().toLowerCase(),
          city: parsed.city.trim(),
          state: parsed.state.trim(),
          pincode: parsed.pincode,
          occupation: parsed.occupation?.trim() || null,
          address: parsed.address.trim(),
          contribution: parsed.contribution?.trim() || null,
          // Never store raw unmasked Aadhaar/PAN in general record
          aadhaarRef: maskIdNumber(parsed.aadhaarNumber),
          panRef: maskIdNumber(parsed.panNumber),
          feeInr: 1000,
        },
      });
      return NextResponse.json({ id: created.id, message: "सदस्यता आवेदन प्राप्त हुआ। सत्यापन के बाद संपर्क किया जाएगा।" }, { status: 201 });
    }

    if (formType === "career") {
      const parsed = careerApplicationSchema.parse(body);
      const created = await prisma.careerApplication.create({
        data: {
          fullName: parsed.fullName.trim(),
          mobile: parsed.mobile.trim(),
          email: parsed.email.trim().toLowerCase(),
          city: parsed.city.trim(),
          position: parsed.position.trim(),
          experience: parsed.experience?.trim() || null,
          portfolioUrl: parsed.portfolioUrl?.trim() || null,
          about: parsed.about?.trim() || null,
        },
      });
      return NextResponse.json({ id: created.id, message: "Your career application has been received." }, { status: 201 });
    }

    if (formType === "newsletter") {
      const parsed = newsletterSchema.parse(body);
      const email = parsed.email.trim().toLowerCase();
      await prisma.newsletterSubscription.upsert({
        where: { email },
        update: { status: "ACTIVE" },
        create: {
          email,
          status: "ACTIVE",
          unsubscribeToken: crypto.randomBytes(24).toString("hex"),
        },
      });
      return NextResponse.json({ ok: true, message: "न्यूज़लेटर सदस्यता सक्रिय हो गई है।" }, { status: 201 });
    }

    if (formType === "ad_track") {
      const id = String(body.placementId || "");
      const event = body.event === "click" ? "click" : "impression";
      if (!id) return NextResponse.json({ error: "Missing placementId" }, { status: 400 });
      await prisma.adPlacement.updateMany({
        where: { id, isActive: true, destinationStatus: "VALID" },
        data:
          event === "click"
            ? { clicksCount: { increment: 1 } }
            : { impressionsCount: { increment: 1 } },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown formType" }, { status: 400 });
  } catch (err) {
    return handleApiError(err);
  }
}
