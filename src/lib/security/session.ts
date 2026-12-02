import crypto from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { RoleCode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hasPermission, PermissionCode } from "./rbac";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  roleCode: RoleCode;
  permissions: string[];
  sessionId: string;
}

function getSessionSecret(): Uint8Array {
  const raw = process.env.AUTH_SESSION_SECRET;
  if (!raw || raw.length < 16) {
    throw new Error(
      "AUTH_SESSION_SECRET environment variable must be configured (min 16 characters)."
    );
  }
  return new TextEncoder().encode(raw);
}

export function getCookieName(): string {
  return process.env.AUTH_COOKIE_NAME || "hka_session";
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createUserSession(params: {
  userId: string;
  email: string;
  roleCode: RoleCode;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ token: string; expiresAt: Date }> {
  const ttlHours = Number(process.env.AUTH_SESSION_TTL_HOURS || "24");
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);

  const session = await prisma.session.create({
    data: {
      tokenHash,
      userId: params.userId,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
      expiresAt,
    },
  });

  const jwt = await new SignJWT({
    sid: session.id,
    tok: rawToken,
    sub: params.userId,
    role: params.roleCode,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(getSessionSecret());

  return { token: jwt, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const jar = await cookies();
  const isHttpsSite = (process.env.NEXT_PUBLIC_SITE_URL || "").startsWith("https://");
  jar.set(getCookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && isHttpsSite,
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(getCookieName());
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  try {
    const jar = await cookies();
    const token = jar.get(getCookieName())?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getSessionSecret());
    const sid = typeof payload.sid === "string" ? payload.sid : null;
    const rawToken = typeof payload.tok === "string" ? payload.tok : null;
    if (!sid || !rawToken) return null;

    const session = await prisma.session.findUnique({
      where: { id: sid },
      include: {
        user: {
          include: {
            role: {
              include: {
                permissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!session) return null;
    if (session.revokedAt) return null;
    if (session.expiresAt < new Date()) return null;
    if (session.tokenHash !== hashToken(rawToken)) return null;
    if (!session.user.isActive) return null;

    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
      roleCode: session.user.role.code,
      permissions: session.user.role.permissions.map((rp) => rp.permission.code),
      sessionId: session.id,
    };
  } catch {
    return null;
  }
}

export async function revokeCurrentSession(): Promise<void> {
  try {
    const user = await getCurrentUser();
    if (user) {
      await prisma.session.update({
        where: { id: user.sessionId },
        data: { revokedAt: new Date() },
      });
    }
  } finally {
    await clearSessionCookie();
  }
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function requireAuth(
  permission?: PermissionCode
): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError("Authentication required", 401);
  }
  if (permission && !hasPermission(user.roleCode, permission, user.permissions)) {
    throw new AuthError("Insufficient permissions", 403);
  }
  return user;
}
