import React from "react";
import { StaticContentPage } from "@/components/public/StaticContentPage";

export const dynamic = "force-dynamic";

export default async function AdsPolicyPage() {
  return <StaticContentPage slug="ads-policy" fallbackTitle="विज्ञापन नीति | Advertisement Policy" />;
}
