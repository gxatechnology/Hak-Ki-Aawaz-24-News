import { describe, it, expect } from "vitest";
import {
  sanitizeArticleHtml,
  validateDestinationUrl,
  extractYouTubeVideoId,
} from "@/lib/security/sanitize";
import { redactSensitiveData, maskIdNumber } from "@/lib/security/audit";
import { validateUploadBuffer } from "@/lib/storage";
import { validateProductionConfig } from "@/lib/security/env-guard";
import { backupRestoreSchema } from "@/lib/validation/schemas";
import { extractImageDimensions } from "@/lib/media/dimensions";
import { getHindiLabel, pickLocalizedName } from "@/lib/i18n/taxonomy";

describe("Security & Sanitization", () => {
  it("strips dangerous script tags and event handlers while keeping editorial HTML", () => {
    const dirty =
      '<p>नमस्ते <strong>भारत</strong></p><script>alert(1)</script><a href="javascript:evil()">bad</a><a href="https://hakkiaawaz.in">good</a>';
    const clean = sanitizeArticleHtml(dirty);
    expect(clean).toContain("<p>नमस्ते <strong>भारत</strong></p>");
    expect(clean).not.toContain("<script>");
    expect(clean).not.toContain("javascript:");
    expect(clean).toContain('href="https://hakkiaawaz.in"');
    expect(clean).toContain('rel="noopener noreferrer"');
  });

  it("blocks non-whitelisted iframes and allows YouTube embeds", () => {
    const dirty =
      '<iframe src="https://evil.example.org/phish"></iframe><iframe src="https://www.youtube.com/embed/drzF8Tldkik"></iframe>';
    const clean = sanitizeArticleHtml(dirty);
    expect(clean).not.toContain("evil.example.org");
    expect(clean).toContain("https://www.youtube.com/embed/drzF8Tldkik");
  });

  it("validates ad destination URLs and flags placeholders", () => {
    expect(validateDestinationUrl("javascript:alert(1)").ok).toBe(false);
    expect(validateDestinationUrl("data:text/html,hi").ok).toBe(false);

    const hashRes = validateDestinationUrl("#");
    expect(hashRes.ok).toBe(true);
    if (hashRes.ok) expect(hashRes.status).toBe("PLACEHOLDER_FLAGGED");

    const exampleRes = validateDestinationUrl("https://example.com");
    expect(exampleRes.ok).toBe(true);
    if (exampleRes.ok) expect(exampleRes.status).toBe("PLACEHOLDER_FLAGGED");

    const validRes = validateDestinationUrl("https://www.8vdigital.com");
    expect(validRes.ok).toBe(true);
    if (validRes.ok) expect(validRes.status).toBe("VALID");
  });

  it("extracts YouTube video IDs from watch, shorts, embed, and youtu.be URLs", () => {
    expect(extractYouTubeVideoId("HMFvJA9hqGM")).toBe("HMFvJA9hqGM");
    expect(extractYouTubeVideoId("https://www.youtube.com/watch?v=o_tZeuqMQbc")).toBe("o_tZeuqMQbc");
    expect(extractYouTubeVideoId("https://www.youtube.com/shorts/eI2JyxQtKu8")).toBe("eI2JyxQtKu8");
    expect(extractYouTubeVideoId("https://youtu.be/drzF8Tldkik")).toBe("drzF8Tldkik");
    expect(extractYouTubeVideoId("not-a-valid-id")).toBeNull();
  });

  it("redacts sensitive keys and masks Aadhaar/PAN numbers", () => {
    const out = redactSensitiveData({
      email: "user@example.org",
      password: "secret123",
      nested: { aadhaar: "123456789012", token: "abc" },
    }) as Record<string, unknown>;
    expect(out.password).toBe("[REDACTED]");
    expect((out.nested as Record<string, unknown>).aadhaar).toBe("[REDACTED]");
    expect(maskIdNumber("123456789012")).toBe("********9012");
    expect(maskIdNumber("ABCDE1234F")).toBe("******234F");
  });

  it("validates upload MIME types, blocks SVG active uploads, and extracts image dimensions", () => {
    const pngBuf = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      0x00, 0x00, 0x03, 0x20, 0x00, 0x00, 0x01, 0xc2,
    ]);
    expect(validateUploadBuffer(pngBuf, "image/png").valid).toBe(true);
    expect(extractImageDimensions(pngBuf, "image/png")).toEqual({ width: 800, height: 450 });
    expect(validateUploadBuffer(Buffer.from("<svg><script>alert(1)</script></svg>"), "image/svg+xml").valid).toBe(false);
    expect(validateUploadBuffer(Buffer.from("not-a-png"), "image/png").valid).toBe(false);
    expect(validateUploadBuffer(pngBuf, "application/x-msdownload").valid).toBe(false);
  });

  it("maps category and region navigation labels cleanly between Hindi and English without fabricating story text", () => {
    expect(getHindiLabel("politics", "Politics")).toBe("राजनीति");
    expect(pickLocalizedName({ slug: "crime", name: "Crime", hindiName: null }, "hi")).toBe("अपराध");
    expect(pickLocalizedName({ slug: "crime", name: "Crime", hindiName: "अपराध" }, "en")).toBe("Crime");
  });

  it("enforces production deployment environment guardrails", () => {
    const badProd = validateProductionConfig({
      DEPLOY_ENV: "production",
      AUTH_SESSION_SECRET: "local-dev-secret",
      DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:5433/hka_dev",
      NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      DEV_SUPER_ADMIN_PASSWORD: "HkaLocalDev!2026#",
    });
    expect(badProd.ok).toBe(false);
    expect(badProd.errors.length).toBeGreaterThanOrEqual(4);

    const goodProd = validateProductionConfig({
      DEPLOY_ENV: "production",
      AUTH_SESSION_SECRET: "9f8e7d6c5b4a3210fedcba9876543210aabbccdd",
      DATABASE_URL: "postgresql://appuser:strongpass@db.internal.news:5432/hka_prod",
      NEXT_PUBLIC_SITE_URL: "https://hakkiaawaz.in",
    });
    expect(goodProd.ok).toBe(true);
    expect(goodProd.errors).toEqual([]);
  });

  it("validates backup restore payloads strictly", () => {
    const okPayload = backupRestoreSchema.safeParse({
      schemaVersion: "2.0.0",
      data: {
        categories: [{ slug: "national", name: "National" }],
        seoRedirects: [{ fromPath: "/old", toPath: "/new", statusCode: 301 }],
      },
    });
    expect(okPayload.success).toBe(true);

    const badPayload = backupRestoreSchema.safeParse({
      data: {
        seoRedirects: [{ fromPath: "missing-slash", toPath: "/new", statusCode: 999 }],
      },
    });
    expect(badPayload.success).toBe(false);
  });
});
