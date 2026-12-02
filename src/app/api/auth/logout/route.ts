import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, revokeCurrentSession } from "@/lib/security/session";
import { writeAuditLog } from "@/lib/security/audit";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (user) {
    await writeAuditLog({
      actorUserId: user.id,
      action: "auth.logout",
      entityType: "User",
      entityId: user.id,
      ipAddress: req.headers.get("x-forwarded-for") || "local",
    });
  }
  await revokeCurrentSession();
  return NextResponse.json({ ok: true });
}
