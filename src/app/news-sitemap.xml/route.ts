import { NextResponse } from "next/server";
import { ArticleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const twoDaysAgo = new Date(Date.now() - 48 * 60 * 60 * 1000);

  let articles = await prisma.article.findMany({
    where: {
      status: ArticleStatus.PUBLISHED,
      publishedAt: { gte: twoDaysAgo },
    },
    orderBy: { publishedAt: "desc" },
    take: 200,
  });

  // Fallback to latest 50 if sample dataset timestamps are older than 48h relative to current wall clock
  if (articles.length === 0) {
    articles = await prisma.article.findMany({
      where: { status: ArticleStatus.PUBLISHED },
      orderBy: { publishedAt: "desc" },
      take: 50,
    });
  }

  const urlsXml = articles
    .map((a) => {
      const pubDate = (a.publishedAt || a.createdAt).toISOString();
      const lang = a.primaryLanguage === "EN" ? "en" : "hi";
      return `  <url>
    <loc>${esc(`${siteUrl}/article/${a.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>Hak Ki Aawaz 24 News</news:name>
        <news:language>${lang}</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${esc(a.headline)}</news:title>
    </news:news>
  </url>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urlsXml}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
