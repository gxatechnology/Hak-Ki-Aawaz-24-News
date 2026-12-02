"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { UiLocale } from "@/lib/i18n/taxonomy";

interface LanguageContextValue {
  locale: UiLocale;
  setLocale: (next: UiLocale) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "hi",
  setLocale: () => {},
});

export function LanguageProvider({
  initialLocale = "hi",
  children,
}: {
  initialLocale?: UiLocale;
  children: React.ReactNode;
}) {
  const [locale, setLocaleState] = useState<UiLocale>(initialLocale);
  const router = useRouter();

  useEffect(() => {
    try {
      const saved = localStorage.getItem("hka_lang");
      if ((saved === "hi" || saved === "en") && saved !== locale) {
        document.cookie = `hka_lang=${saved}; path=/; max-age=31536000; SameSite=Lax`;
        setLocaleState(saved);
      }
    } catch {
      // ignore storage access errors
    }
  }, [locale]);

  const setLocale = (next: UiLocale) => {
    setLocaleState(next);
    try {
      localStorage.setItem("hka_lang", next);
    } catch {
      // ignore
    }
    document.cookie = `hka_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = next;
    router.refresh();
  };

  return (
    <LanguageContext.Provider value={{ locale, setLocale }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
