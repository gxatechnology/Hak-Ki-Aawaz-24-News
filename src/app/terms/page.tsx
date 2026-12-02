import React from "react";
import { StaticContentPage } from "@/components/public/StaticContentPage";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  return <StaticContentPage slug="terms" fallbackTitle="उपयोग की शर्तें | Terms of Use" />;
}
