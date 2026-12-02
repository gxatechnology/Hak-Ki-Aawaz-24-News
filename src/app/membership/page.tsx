import React from "react";
import { PublicShell } from "@/components/public/PublicShell";
import { MembershipForm } from "@/components/public/PublicForms";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const CLEAN_MEMBERSHIP_CLAUSES = [
  "यह हक की आवाज़ 24 न्यूज़ की एक बार की सदस्यता व भागीदारी कार्ड है। यह केवल स्वयंसेवी / समर्थक सदस्यता है।",
  "यह सदस्यता यह नहीं दर्शाती कि धारक किसी सरकारी विभाग, पुलिस या किसी सार्वजनिक प्राधिकरण का कर्मचारी, अधिकारी, एजेंट या प्रतिनिधि है, और इससे किसी भी प्रकार की सरकारी अनुमति, लाइसेंस या विशेषाधिकार नहीं मिलता।",
  "संगठन किसी भी अवैध गतिविधि, हिंसा या अनुचित आचरण का समर्थन नहीं करता। ऐसी गतिविधि में शामिल पाए गए सदस्य की सदस्यता रद्द की जाएगी।",
  "किसी कार्यक्रम, गतिविधि या भागीदारी से उत्पन्न होने वाले किसी भी नुकसान, चोट या विवाद के लिए संगठन जिम्मेदार नहीं होगा।",
  "₹1,000 का शुल्क एक बार का है। इसमें सदस्यता ID कार्ड और सदस्यता प्रमाण-पत्र शामिल है। कार्ड जारी होने के बाद शुल्क वापस नहीं होगा।",
  "सुरक्षा एवं गोपनीयता: आपका आधार और पैन नंबर केवल पहचान सत्यापन के लिए उपयोग किया जाता है तथा सिस्टम में केवल अंतिम 4 अंक (मास्क रूप में) संग्रहीत किए जाते हैं।",
];

export default async function MembershipPage() {
  const page = await prisma.staticPage.findUnique({ where: { slug: "membership" } });
  const rawText = page?.bodyText || "";
  const idx = rawText.indexOf("नियम और शर्तें");
  const termsOnly = idx >= 0 ? rawText.slice(idx + "नियम और शर्तें".length).trim() : "";
  const clauses = termsOnly
    ? termsOnly
        .split(/\n+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 20 && !s.includes("मैंने ऊपर दी गई शर्तें"))
    : CLEAN_MEMBERSHIP_CLAUSES;

  return (
    <PublicShell>
      <header className="mb-6 border-b-2 border-[var(--accent-crimson)] pb-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">सदस्य बनें · Membership</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          एक बार का समर्थक शुल्क: ₹1,000 (सदस्यता ID कार्ड और प्रमाण-पत्र शामिल)।
        </p>
      </header>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <MembershipForm />
        </div>
        <aside className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
          <h2 className="mb-4 border-b border-[var(--border-hairline)] pb-2 text-base font-bold">
            नियम, शर्तें एवं सत्यापन नीति
          </h2>
          <ul className="space-y-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {clauses.map((c, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-crimson)]" aria-hidden="true" />
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </PublicShell>
  );
}
