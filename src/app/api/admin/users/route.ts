import { NextRequest, NextResponse } from "next/server";
import { RoleCode } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/security/session";
import { PERMISSIONS } from "@/lib/security/rbac";
import { handleApiError } from "@/lib/http/api-response";
import { hashPassword } from "@/lib/security/password";
import { writeAuditLog } from "@/lib/security/audit";
import { z } from "zod";

export async function GET() {
  try {
    await requireAuth(PERMISSIONS.USERS_MANAGE);
    const [users, roles, permissions] = await Promise.all([
      prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          isActive: true,
          lastLoginAt: true,
          createdAt: true,
          role: { select: { id: true, code: true, name: true } },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.role.findMany({
        include: {
          permissions: { include: { permission: true } },
          _count: { select: { users: true } },
        },
        orderBy: { code: "asc" },
      }),
      prisma.permission.findMany({ orderBy: { code: "asc" } }),
    ]);

    return NextResponse.json({ users, roles, permissions });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const actor = await requireAuth(PERMISSIONS.USERS_MANAGE);
    const data = z
      .object({
        email: z.string().email().max(200),
        name: z.string().min(2).max(120),
        password: z.string().min(10).max(200),
        roleCode: z.nativeEnum(RoleCode),
      })
      .parse(await req.json());

    if (data.roleCode === RoleCode.SUPER_ADMIN && actor.roleCode !== RoleCode.SUPER_ADMIN) {
      return NextResponse.json({ error: "Only Super Admin can assign SUPER_ADMIN role" }, { status: 403 });
    }

    const role = await prisma.role.findUnique({ where: { code: data.roleCode } });
    if (!role) return NextResponse.json({ error: "Role not found" }, { status: 404 });

    const passwordHash = await hashPassword(data.password);
    const created = await prisma.user.create({
      data: {
        email: data.email.trim().toLowerCase(),
        name: data.name.trim(),
        passwordHash,
        roleId: role.id,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        role: { select: { code: true, name: true } },
      },
    });

    await writeAuditLog({
      actorUserId: actor.id,
      action: "user.create",
      entityType: "User",
      entityId: created.id,
      details: { email: created.email, roleCode: data.roleCode },
    });
    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const actor = await requireAuth(PERMISSIONS.USERS_MANAGE);
    const data = z
      .object({
        id: z.string().min(1),
        isActive: z.boolean().optional(),
        roleCode: z.nativeEnum(RoleCode).optional(),
      })
      .parse(await req.json());

    let roleId: string | undefined;
    if (data.roleCode) {
      if (data.roleCode === RoleCode.SUPER_ADMIN && actor.roleCode !== RoleCode.SUPER_ADMIN) {
        return NextResponse.json({ error: "Only Super Admin can assign SUPER_ADMIN role" }, { status: 403 });
      }
      const r = await prisma.role.findUnique({ where: { code: data.roleCode } });
      if (!r) return NextResponse.json({ error: "Role not found" }, { status: 404 });
      roleId = r.id;
    }

    const updated = await prisma.user.update({
      where: { id: data.id },
      data: {
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(roleId ? { roleId } : {}),
      },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        role: { select: { code: true, name: true } },
      },
    });

    await writeAuditLog({
      actorUserId: actor.id,
      action: "user.update",
      entityType: "User",
      entityId: updated.id,
      details: { isActive: updated.isActive, roleCode: updated.role.code },
    });
    return NextResponse.json({ user: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
