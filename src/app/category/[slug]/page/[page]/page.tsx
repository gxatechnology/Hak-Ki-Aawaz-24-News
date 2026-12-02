import React from "react";
import { CategoryView } from "@/components/public/CategoryView";

export const dynamic = "force-dynamic";

export default async function CategoryPaginatedPage({
  params,
}: {
  params: Promise<{ slug: string; page: string }>;
}) {
  const { slug, page } = await params;
  return <CategoryView slug={slug} pageNum={Math.max(1, Number(page || "1"))} />;
}
