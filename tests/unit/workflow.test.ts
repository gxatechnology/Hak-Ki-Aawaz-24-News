import { describe, it, expect } from "vitest";
import { ArticleStatus, RoleCode } from "@prisma/client";
import { hasPermission, PERMISSIONS } from "@/lib/security/rbac";
import { canTransitionStatus } from "@/lib/services/articles";

describe("RBAC & Editorial Workflow", () => {
  it("enforces least-privilege permissions per role", () => {
    expect(hasPermission(RoleCode.SUPER_ADMIN, PERMISSIONS.USERS_MANAGE)).toBe(true);
    expect(hasPermission(RoleCode.EDITOR, PERMISSIONS.ARTICLES_PUBLISH)).toBe(true);
    expect(hasPermission(RoleCode.EDITOR, PERMISSIONS.USERS_MANAGE)).toBe(false);
    expect(hasPermission(RoleCode.REPORTER, PERMISSIONS.ARTICLES_CREATE)).toBe(true);
    expect(hasPermission(RoleCode.REPORTER, PERMISSIONS.ARTICLES_PUBLISH)).toBe(false);
    expect(hasPermission(RoleCode.AD_MANAGER, PERMISSIONS.ADS_MANAGE)).toBe(true);
    expect(hasPermission(RoleCode.AD_MANAGER, PERMISSIONS.ARTICLES_PUBLISH)).toBe(false);
    expect(hasPermission(RoleCode.MEDIA_MANAGER, PERMISSIONS.MEDIA_MANAGE)).toBe(true);
  });

  it("enforces article workflow transitions and publishing privileges", () => {
    expect(canTransitionStatus(ArticleStatus.DRAFT, ArticleStatus.IN_REVIEW, false)).toBe(true);
    expect(canTransitionStatus(ArticleStatus.DRAFT, ArticleStatus.PUBLISHED, false)).toBe(false);
    expect(canTransitionStatus(ArticleStatus.DRAFT, ArticleStatus.PUBLISHED, true)).toBe(false);
    expect(canTransitionStatus(ArticleStatus.IN_REVIEW, ArticleStatus.PUBLISHED, true)).toBe(true);
    expect(canTransitionStatus(ArticleStatus.APPROVED, ArticleStatus.SCHEDULED, true)).toBe(true);
    expect(canTransitionStatus(ArticleStatus.PUBLISHED, ArticleStatus.ARCHIVED, true)).toBe(true);
  });
});
