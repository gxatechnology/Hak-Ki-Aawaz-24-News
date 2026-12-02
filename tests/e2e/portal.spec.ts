import { test, expect } from "@playwright/test";

const ADMIN_EMAIL = process.env.DEV_SUPER_ADMIN_EMAIL || "admin@local.hakkiaawaz.test";
const ADMIN_PASS = process.env.DEV_SUPER_ADMIN_PASSWORD || "HkaLocalDev!2026#";

test.describe("Hak Ki Aawaz 24 News — Public Portal & Custom CMS E2E", () => {
  test("Public pages load with Hindi text, responsive layouts, and zero console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    const publicRoutes = [
      "/",
      "/latest",
      "/breaking",
      "/category/gurugram",
      "/category/haryana",
      "/state/haryana",
      "/city/gurugram",
      "/videos",
      "/live",
      "/about",
      "/contact",
      "/advertise",
      "/membership",
      "/career",
      "/certification",
      "/privacy",
      "/terms",
      "/ads-policy",
      "/search?q=%E0%A4%97%E0%A5%81%E0%A4%B0%E0%A5%81%E0%A4%97%E0%A5%8D%E0%A4%B0%E0%A4%BE%E0%A4%AE",
    ];

    for (const route of publicRoutes) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(res?.status(), `Status for ${route}`).toBe(200);
    }

    // Verify Hindi typography and dark/light theme persistence across full page navigation
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText("हक की आवाज़ 24 न्यूज़");
    const emptyImgs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("img")).filter((img) => !img.getAttribute("src")).length
    );
    expect(emptyImgs, "No <img> elements should have empty src").toBe(0);

    // Verify bilingual navigation switcher updates header labels cleanly
    const langBtn = page.getByRole("button", { name: /Switch navigation language to English/i });
    await langBtn.click();
    await expect(page.locator("header nav")).toContainText("Politics");
    await page.getByRole("button", { name: /भाषा हिंदी में बदलें/i }).click();
    await expect(page.locator("header nav")).toContainText("राजनीति");

    const toggleBtn = page.getByRole("button", { name: /Switch to dark mode/i });
    await toggleBtn.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.goto("/latest", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    // Check responsive viewports for horizontal overflow
    for (const vp of [
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Overflow at ${vp.width}x${vp.height}`).toBe(false);
    }

    expect(errors).toEqual([]);
  });

  test("Legacy SEO redirects, sitemaps, RSS, and 404 page work properly", async ({ page, request }) => {
    const redirRes = await page.goto("/category/uttar-pradesh", { waitUntil: "domcontentloaded" });
    expect(redirRes?.status()).toBe(200);
    expect(page.url()).toContain("/category/utter-pardesh");

    const sm = await request.get("/sitemap.xml");
    expect(sm.status()).toBe(200);
    expect(await sm.text()).toContain("/article/");

    const newsSm = await request.get("/news-sitemap.xml");
    expect(newsSm.status()).toBe(200);
    expect(await newsSm.text()).toContain("<news:publication>");

    const rss = await request.get("/rss.xml");
    expect(rss.status()).toBe(200);
    expect(await rss.text()).toContain("<rss version=\"2.0\">");

    const notFoundRes = await page.goto("/non-existent-article-page-404-check");
    expect(notFoundRes?.status()).toBe(404);
  });

  test("Admin login, RBAC enforcement, article publishing, breaking news, and logout", async ({ page }) => {
    // Unauthenticated /admin redirects to /admin/login
    await page.goto("/admin", { waitUntil: "domcontentloaded" });
    expect(page.url()).toContain("/admin/login");

    // Sign in as Super Admin
    await page.fill("#admin-email", ADMIN_EMAIL);
    await page.fill("#admin-password", ADMIN_PASS);
    await page.getByRole("button", { name: /Sign In to CMS/i }).click();
    await page.waitForURL("**/admin", { timeout: 15000 });
    await expect(page.locator("h1")).toContainText("Editorial & Operations Dashboard");

    // Create & publish a test Hindi article
    const slug = `e2e-test-${Date.now()}`;
    const headline = `ई2ई सत्यापन समाचार ${Date.now()}`;
    await page.goto("/admin/articles/new", { waitUntil: "networkidle" });
    await page.locator(".ProseMirror[contenteditable='true']").waitFor({ state: "visible" });
    const headlineInput = page.locator('input[placeholder="मुख्य शीर्षक लिखें..."]');
    await headlineInput.fill(headline);
    await expect(headlineInput).toHaveValue(headline);
    await page.locator("input.font-mono").fill(slug);
    await page.locator(".ProseMirror").fill("यह स्वचालित एंड-टू-एंड परीक्षण के लिए प्रकाशित समाचार है।");
    await page.getByRole("button", { name: /Publish Live/i }).click();
    await page.waitForURL(/\/admin\/articles\/(?!new)[^/]+$/, { timeout: 15000 });
    await expect(page.locator("main")).toContainText("Status: PUBLISHED");
    const createdArticleId = page.url().split("/").pop()!;

    // Verify published article appears on public site
    const pubRes = await page.goto(`/article/${slug}`, { waitUntil: "domcontentloaded" });
    expect(pubRes?.status()).toBe(200);
    await expect(page.locator("h1")).toContainText(headline);

    // Hard-delete E2E test article so local DB stays clean
    const delRes = await page.request.delete(`/api/admin/articles/${createdArticleId}?hard=true`);
    expect(delRes.status()).toBe(200);

    // Check Real Visual Homepage Builder, Breaking News, Media Library, Ads & Settings inside CMS
    await page.goto("/admin/homepage", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toContainText("Real Visual Homepage Builder");
    await expect(page.locator("main")).toContainText("Live Rendered Public Preview");
    await page.goto("/admin/breaking", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toContainText("Breaking News");
    await page.goto("/admin/media", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toContainText("Media Library");
    await page.goto("/admin/ads", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toContainText("Advertisement Campaign Manager");
    await page.goto("/admin/settings", { waitUntil: "domcontentloaded" });
    await expect(page.locator("h1")).toContainText("Website Settings");

    // Verify Mobile Admin Hamburger Drawer opens cleanly on 390x844
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: /Open admin menu/i }).click();
    await expect(page.getByRole("dialog", { name: /Admin Navigation Drawer/i })).toBeVisible();
    await page.getByRole("button", { name: /Close admin menu/i }).click();
    await page.setViewportSize({ width: 1280, height: 800 });
    const backupRes = await page.request.post("/api/admin/operations", {
      data: { scope: "backup_export" },
    });
    expect(backupRes.status()).toBe(200);
    const backupJson = await backupRes.json();
    expect(backupJson.schemaVersion).toBe("2.0.0");

    // Logout and verify /admin is protected again
    await page.getByRole("button", { name: /Logout/i }).first().click();
    await page.waitForURL("**/admin/login");

    // Verify Reporter RBAC restriction: cannot access /api/admin/users
    await page.fill("#admin-email", "reporter@local.hakkiaawaz.test");
    await page.fill("#admin-password", ADMIN_PASS);
    await page.getByRole("button", { name: /Sign In to CMS/i }).click();
    await page.waitForURL("**/admin");
    const forbiddenRes = await page.request.get("/api/admin/users");
    expect(forbiddenRes.status()).toBe(403);
  });
});
