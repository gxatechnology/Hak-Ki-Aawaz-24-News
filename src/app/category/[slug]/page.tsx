import React from "react";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { CategoryView } from "@/components/public/CategoryView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = await prisma.category.findUnique({ where: { slug } });
  if (!cat) return { title: "Category Not Found" };
  return {
    title: cat.seoTitle || `${cat.name} News`,
    description: cat.seoDescription || `Latest news from ${cat.name}`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const pageNum = Math.max(1, Number(sp.page || "1"));
  return <CategoryView slug={slug} pageNum={pageNum} />;
}
