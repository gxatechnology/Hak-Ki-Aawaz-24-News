import React from "react";
import { StaticContentPage } from "@/components/public/StaticContentPage";

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  return <StaticContentPage slug="about" fallbackTitle="हमारे बारे में | Hak Ki Aawaz 24 News" />;
}
