import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import type { SupportedLanguage } from "@/types/auth";

export function useLanguage() {
  const { i18n } = useTranslation();
  const currentLanguage: SupportedLanguage = i18n.language === "en" ? "en" : "id";

  useEffect(() => {
    document.documentElement.lang = currentLanguage;
  }, [currentLanguage]);

  const setLanguage = useCallback(
    async (lang: SupportedLanguage) => {
      await i18n.changeLanguage(lang);
      document.documentElement.lang = lang;
    },
    [i18n]
  );

  const toggleLanguage = useCallback(async () => {
    const next: SupportedLanguage = currentLanguage === "id" ? "en" : "id";
    await setLanguage(next);
  }, [currentLanguage, setLanguage]);

  return {
    language: currentLanguage,
    setLanguage,
    toggleLanguage,
  };
}
