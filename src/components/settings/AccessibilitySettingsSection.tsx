import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Accessibility, AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useTheme, type FontSizePreference } from "@/hooks/ThemeContext";
import { useUpdateUserSettings } from "@/hooks/useSettings";
import type { UserSettingsRow } from "@/services/settings.service";

interface AccessibilitySettingsSectionProps {
  settings: UserSettingsRow;
}

export function AccessibilitySettingsSection({ settings }: AccessibilitySettingsSectionProps) {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { fontSize, applyAppearance } = useTheme();
  const updateSettings = useUpdateUserSettings(userId ?? undefined);

  const [localFontSize, setLocalFontSize] = useState<FontSizePreference>(
    settings.font_size || fontSize,
  );
  const [highContrast, setHighContrast] = useState(settings.high_contrast);
  const [reduceMotion, setReduceMotion] = useState(settings.reduce_motion);
  const [keyboardFocus, setKeyboardFocus] = useState(settings.keyboard_focus_enhanced);
  const [screenReaderHints, setScreenReaderHints] = useState(settings.screen_reader_hints);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    applyAppearance({
      fontSize: localFontSize,
      highContrast,
      reduceMotion,
      keyboardFocusEnhanced: keyboardFocus,
      screenReaderHints,
    });
    try {
      await updateSettings.mutateAsync({
        font_size: localFontSize,
        high_contrast: highContrast,
        reduce_motion: reduceMotion,
        keyboard_focus_enhanced: keyboardFocus,
        screen_reader_hints: screenReaderHints,
      });
      setBanner({ type: "success", text: t("settingsCenter.savedBanner") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    }
  };

  return (
    <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          aria-live={screenReaderHints ? "assertive" : "polite"}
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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Accessibility className="h-4 w-4 text-brand-teal" />
            {t("settingsCenter.accessibility.title")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.accessibility.desc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-brand-ink">
              {t("settingsCenter.appearance.fontSizeTitle")}
            </p>
            <div className="flex flex-wrap gap-2">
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
                  size="sm"
                  variant={localFontSize === item.key ? "teal" : "outline"}
                  onClick={() => {
                    setLocalFontSize(item.key);
                    applyAppearance({ fontSize: item.key });
                  }}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="flex items-start gap-3 rounded-xl border border-border bg-brand-surface p-3.5 text-xs">
              <input
                type="checkbox"
                checked={highContrast}
                onChange={(e) => {
                  setHighContrast(e.target.checked);
                  applyAppearance({ highContrast: e.target.checked });
                }}
                className="mt-0.5 h-4 w-4"
              />
              <div>
                <p className="font-bold text-brand-ink">
                  {t("settingsCenter.accessibility.highContrastLabel")}
                </p>
                <p className="text-brand-muted">
                  {t("settingsCenter.accessibility.highContrastDesc")}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-border bg-brand-surface p-3.5 text-xs">
              <input
                type="checkbox"
                checked={reduceMotion}
                onChange={(e) => {
                  setReduceMotion(e.target.checked);
                  applyAppearance({ reduceMotion: e.target.checked });
                }}
                className="mt-0.5 h-4 w-4"
              />
              <div>
                <p className="font-bold text-brand-ink">
                  {t("settingsCenter.accessibility.reduceMotionLabel")}
                </p>
                <p className="text-brand-muted">
                  {t("settingsCenter.accessibility.reduceMotionDesc")}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-border bg-brand-surface p-3.5 text-xs">
              <input
                type="checkbox"
                checked={keyboardFocus}
                onChange={(e) => {
                  setKeyboardFocus(e.target.checked);
                  applyAppearance({ keyboardFocusEnhanced: e.target.checked });
                }}
                className="mt-0.5 h-4 w-4"
              />
              <div>
                <p className="font-bold text-brand-ink">
                  {t("settingsCenter.accessibility.keyboardNavLabel")}
                </p>
                <p className="text-brand-muted">
                  {t("settingsCenter.accessibility.keyboardNavDesc")}
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 rounded-xl border border-border bg-brand-surface p-3.5 text-xs">
              <input
                type="checkbox"
                checked={screenReaderHints}
                onChange={(e) => {
                  setScreenReaderHints(e.target.checked);
                  applyAppearance({ screenReaderHints: e.target.checked });
                }}
                className="mt-0.5 h-4 w-4"
              />
              <div>
                <p className="font-bold text-brand-ink">
                  {t("settingsCenter.accessibility.screenReaderLabel")}
                </p>
                <p className="text-brand-muted">
                  {t("settingsCenter.accessibility.screenReaderDesc")}
                </p>
              </div>
            </label>
          </div>

          <Button type="submit" variant="teal" disabled={updateSettings.isPending}>
            {updateSettings.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {t("settingsCenter.accessibility.saveAccessibilityButton")}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
