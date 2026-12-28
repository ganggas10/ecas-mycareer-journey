import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Monitor,
  Moon,
  Palette,
  Sun,
  Type,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import {
  useTheme,
  type AccentColorPreference,
  type FontSizePreference,
  type ThemePreference,
} from "@/hooks/ThemeContext";
import { useUpdateUserSettings } from "@/hooks/useSettings";
import { profileService } from "@/services/profile.service";
import type { SupportedLanguage } from "@/types/auth";
import { cn } from "@/lib/utils";

const ACCENT_SWATCHES: Array<{ key: AccentColorPreference; color: string }> = [
  { key: "teal", color: "#0F9D92" },
  { key: "blue", color: "#2563EB" },
  { key: "purple", color: "#7556D8" },
  { key: "navy", color: "#173B70" },
];

export function AppearanceSettingsSection() {
  const { t } = useTranslation();
  const { userId, refreshAuth } = useAuth();
  const { language, setLanguage } = useLanguage();
  const { themePreference, fontSize, accentColor, applyAppearance } = useTheme();
  const updateSettings = useUpdateUserSettings(userId ?? undefined);

  const [savingLang, setSavingLang] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleLanguageChange = async (lang: SupportedLanguage) => {
    setSavingLang(true);
    setBanner(null);
    try {
      await setLanguage(lang);
      if (userId) {
        await profileService.updateProfileFields(userId, { preferred_language: lang });
        await refreshAuth();
      }
      setBanner({ type: "success", text: t("settingsPage.languageSaved") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    } finally {
      setSavingLang(false);
    }
  };

  const handleThemeChange = async (mode: ThemePreference) => {
    setBanner(null);
    applyAppearance({ themeMode: mode });
    if (!userId) return;
    try {
      await updateSettings.mutateAsync({ theme_mode: mode });
      setBanner({ type: "success", text: t("settingsCenter.savedBanner") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    }
  };

  const handleFontSizeChange = async (size: FontSizePreference) => {
    setBanner(null);
    applyAppearance({ fontSize: size });
    if (!userId) return;
    try {
      await updateSettings.mutateAsync({ font_size: size });
      setBanner({ type: "success", text: t("settingsCenter.savedBanner") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    }
  };

  const handleAccentChange = async (accent: AccentColorPreference) => {
    setBanner(null);
    applyAppearance({ accentColor: accent });
    if (!userId) return;
    try {
      await updateSettings.mutateAsync({ accent_color: accent });
      setBanner({ type: "success", text: t("settingsCenter.savedBanner") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={
            banner.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-800"
              : "flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          }
        >
          {banner.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Language Selector */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Globe className="h-4 w-4 text-brand-teal" />
            {t("settingsPage.languageTitle")}
          </CardTitle>
          <CardDescription>{t("settingsPage.languageDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {(["id", "en"] as const).map((lang) => (
            <Button
              key={lang}
              type="button"
              variant={language === lang ? "navy" : "outline"}
              disabled={savingLang}
              onClick={() => void handleLanguageChange(lang)}
            >
              {lang === "id" ? "Bahasa Indonesia (ID)" : "English (EN)"}
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Theme Mode (Light / Dark / System Default) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Moon className="h-4 w-4 text-brand-purple" />
            {t("settingsCenter.appearance.themeTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.appearance.themeDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {(
            [
              { key: "light", label: t("settingsCenter.appearance.light"), icon: Sun },
              { key: "dark", label: t("settingsCenter.appearance.dark"), icon: Moon },
              { key: "system", label: t("settingsCenter.appearance.system"), icon: Monitor },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = themePreference === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => void handleThemeChange(item.key)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-4 text-left transition",
                  active
                    ? "border-brand-teal bg-brand-teal/10 text-brand-ink shadow-soft"
                    : "border-border bg-card text-brand-muted hover:bg-muted hover:text-brand-ink",
                )}
              >
                <Icon className={cn("h-5 w-5", active ? "text-brand-teal" : "text-brand-muted")} />
                <span className="text-sm font-semibold">{item.label}</span>
              </button>
            );
          })}
        </CardContent>
      </Card>

      {/* Text Size */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Type className="h-4 w-4 text-brand-navy" />
            {t("settingsCenter.appearance.fontSizeTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.appearance.fontSizeDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {(
            [
              { key: "small", label: t("settingsCenter.appearance.fontSmall") },
              { key: "normal", label: t("settingsCenter.appearance.fontNormal") },
              { key: "large", label: t("settingsCenter.appearance.fontLarge") },
            ] as const
          ).map((item) => (
            <Button
              key={item.key}
              type="button"
              variant={fontSize === item.key ? "teal" : "outline"}
              onClick={() => void handleFontSizeChange(item.key)}
            >
              {item.label}
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* Accent Color */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Palette className="h-4 w-4 text-brand-teal" />
            {t("settingsCenter.appearance.accentTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.appearance.accentDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {ACCENT_SWATCHES.map((swatch) => {
            const active = accentColor === swatch.key;
            return (
              <button
                key={swatch.key}
                type="button"
                onClick={() => void handleAccentChange(swatch.key)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-sm font-semibold transition",
                  active
                    ? "border-primary bg-primary/10 text-brand-ink"
                    : "border-border bg-card text-brand-muted hover:bg-muted hover:text-brand-ink",
                )}
              >
                <span
                  className="h-4 w-4 rounded-full border border-white/40 shadow-sm"
                  style={{ backgroundColor: swatch.color }}
                />
                {t(`settingsCenter.appearance.accents.${swatch.key}`)}
              </button>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
