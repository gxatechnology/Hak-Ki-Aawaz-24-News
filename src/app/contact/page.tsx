import React from "react";
import { PublicShell } from "@/components/public/PublicShell";
import { ContactForm } from "@/components/public/PublicForms";
import { getSiteChromeData } from "@/lib/services/public-data";
import { Mail, Phone, MessageSquare } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const chrome = await getSiteChromeData();
  const whatsapp = chrome.socialProfiles.find((s) => s.platform === "whatsapp");

  return (
    <PublicShell>
      <header className="mb-6 border-b-2 border-[var(--accent-crimson)] pb-3">
        <h1 className="text-2xl font-extrabold sm:text-3xl">संपर्क करें · Contact Us</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          खबर भेजने, विज्ञापन, सुधार या सदस्यता से जुड़ी जानकारी के लिए संपर्क करें।
        </p>
      </header>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <ContactForm />
        </div>
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
            <h2 className="text-base font-bold">Newsroom Contact</h2>
            <p className="flex items-center gap-2 text-sm">
              <Phone className="h-4 w-4 text-[var(--accent-crimson)]" />
              <a href={`tel:${chrome.identity.phone.replace(/\s+/g, "")}`} className="font-semibold hover:underline">
                {chrome.identity.phone}
              </a>
            </p>
            <p className="flex items-center gap-2 text-sm">
              <Mail className="h-4 w-4 text-[var(--accent-crimson)]" />
              <a href={`mailto:${chrome.identity.email}`} className="font-semibold hover:underline">
                {chrome.identity.email}
              </a>
            </p>
            {whatsapp && (
              <a
                href={whatsapp.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <MessageSquare className="h-4 w-4" />
                WhatsApp पर संदेश भेजें
              </a>
            )}
          </div>
        </aside>
      </div>
    </PublicShell>
  );
}
