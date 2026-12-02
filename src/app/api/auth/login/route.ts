import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation/schemas";
import { verifyPassword } from "@/lib/security/password";
import { createUserSession, setSessionCookie } from "@/lib/security/session";
import { checkLoginRateLimit, recordLoginAttempt } from "@/lib/security/rate-limit";
import { writeAuditLog } from "@/lib/security/audit";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid email or password format", issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";

    const rateByEmail = await checkLoginRateLimit(email);
    const rateByIp = await checkLoginRateLimit(`ip:${ip}`);
    if (!rateByEmail.allowed || !rateByIp.allowed) {
      return NextResponse.json(
        { error: "Too many failed login attempts. Please wait 15 minutes and try again." },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    const valid = user && user.isActive && (await verifyPassword(parsed.data.password, user.passwordHash));
    if (!valid || !user) {
      await recordLoginAttempt({ identifier: email, success: false, ipAddress: ip });
      await recordLoginAttempt({ identifier: `ip:${ip}`, success: false, ipAddress: ip });
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    await recordLoginAttempt({ identifier: email, success: true, ipAddress: ip });
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const { token, expiresAt } = await createUserSession({
      userId: user.id,
      email: user.email,
      roleCode: user.role.code,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent"),
    });
    await setSessionCookie(token, expiresAt);

    await writeAuditLog({
      actorUserId: user.id,
      action: "auth.login",
      entityType: "User",
      entityId: user.id,
      ipAddress: ip,
      details: { role: user.role.code },
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roleCode: user.role.code,
      },
    });
  } catch (err) {
    console.error("[auth/login] error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
