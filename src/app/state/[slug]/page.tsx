import React from "react";
import { RegionNewsView } from "@/components/public/RegionNewsView";

export const dynamic = "force-dynamic";

export default async function StatePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  return <RegionNewsView slug={slug} pageNum={Math.max(1, Number(sp.page || "1"))} kind="state" />;
}
