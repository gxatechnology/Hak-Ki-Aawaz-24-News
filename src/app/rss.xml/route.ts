import { NextResponse } from "next/server";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const articles = await prisma.article.findMany({
    where: { status: ArticleStatus.PUBLISHED },
    include: { category: true, author: true },
    orderBy: { publishedAt: "desc" },
    take: 50,
  });

  const itemsXml = articles
    .map((a) => {
      const link = `${siteUrl}/article/${a.slug}`;
      return `    <item>
      <title>${esc(a.headline)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
      <pubDate>${(a.publishedAt || a.createdAt).toUTCString()}</pubDate>
      <category>${esc(a.category.name)}</category>
      <description>${esc(a.summary || a.bodyText.slice(0, 240))}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Hak Ki Aawaz 24 News</title>
    <link>${esc(siteUrl)}</link>
    <description>दिल्ली NCR की हर बड़ी खबर सबसे पहले — हक की आवाज़ 24 न्यूज़</description>
    <language>hi-in</language>
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
