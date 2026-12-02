import React from "react";
import { StaticContentPage } from "@/components/public/StaticContentPage";

export const dynamic = "force-dynamic";

export default async function PrivacyPage() {
  return <StaticContentPage slug="privacy" fallbackTitle="गोपनीयता नीति | Privacy Policy" />;
}
