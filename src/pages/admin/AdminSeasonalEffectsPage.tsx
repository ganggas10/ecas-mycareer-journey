import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Moon,
  Save,
  Sliders,
  Snowflake,
  Sparkles,
  Sun,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSaveSeasonalSettings, useSeasonalEffects } from "@/hooks/SeasonalContext";
import {
  evaluateSeasonalStatus,
  type SeasonalIntensity,
  type SeasonalSettingsInput,
  type SeasonalThemeType,
} from "@/services/seasonal.service";
import { SeasonalEffectsOverlay } from "@/components/seasonal/SeasonalEffectsOverlay";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function toLocalDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminSeasonalEffectsPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { settings, runtimeStatus, isLoading, isPreviewing, setPreviewOverride } =
    useSeasonalEffects();
  const saveMutation = useSaveSeasonalSettings(userId ?? undefined);

  const [form, setForm] = useState<SeasonalSettingsInput>(settings);
  const [startInput, setStartInput] = useState("");
  const [endInput, setEndInput] = useState("");
  const [previewBoxTheme, setPreviewBoxTheme] = useState<"dark" | "light">("dark");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    setForm(settings);
    setStartInput(toLocalDateTimeInput(settings.start_date));
    setEndInput(toLocalDateTimeInput(settings.end_date));
  }, [settings]);

  useEffect(() => {
    return () => setPreviewOverride(null);
  }, [setPreviewOverride]);

  useEffect(() => {
    if (isPreviewing) {
      setPreviewOverride({ ...form, is_enabled: true });
    }
  }, [form, isPreviewing, setPreviewOverride]);

  if (isLoading) return <LoadingSpinner />;

  const applyIntensityPreset = (preset: SeasonalIntensity) => {
    if (preset === "low") {
      setForm((prev) => ({
        ...prev,
        animation_intensity: "low",
        particle_count: 30,
        snow_intensity: 35,
        snowflake_size: 85,
        animation_speed: 35,
        rotation_speed: 30,
        glow_intensity: 40,
        firework_intensity: 25,
        confetti_intensity: 30,
        santa_frequency: 25,
      }));
    } else if (preset === "medium") {
      setForm((prev) => ({
        ...prev,
        animation_intensity: "medium",
        particle_count: 55,
        snow_intensity: 55,
        snowflake_size: 100,
        animation_speed: 50,
        rotation_speed: 50,
        glow_intensity: 60,
        firework_intensity: 45,
        confetti_intensity: 50,
        santa_frequency: 40,
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        animation_intensity: "high",
        particle_count: 105,
        snow_intensity: 85,
        snowflake_size: 120,
        animation_speed: 70,
        rotation_speed: 75,
        glow_intensity: 85,
        firework_intensity: 75,
        confetti_intensity: 80,
        santa_frequency: 70,
      }));
    }
  };

  const applyDefaultHolidayPeriod = () => {
    const now = new Date();
    const startYear = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
    const startIso = `${startYear}-12-15T00:00`;
    const endIso = `${startYear + 1}-01-05T23:59`;
    setStartInput(startIso);
    setEndInput(endIso);
    setForm((prev) => ({
      ...prev,
      activation_mode: "auto",
      timezone: "Asia/Jakarta",
      start_date: new Date(startIso).toISOString(),
      end_date: new Date(endIso).toISOString(),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);

    const parsedStart = startInput ? new Date(startInput).toISOString() : null;
    const parsedEnd = endInput ? new Date(endInput).toISOString() : null;

    if (parsedStart && parsedEnd && new Date(parsedEnd) < new Date(parsedStart)) {
      setBanner({ type: "error", text: t("seasonal.invalidDateRange") });
      return;
    }

    try {
      await saveMutation.mutateAsync({
        ...form,
        start_date: parsedStart,
        end_date: parsedEnd,
      });
      setPreviewOverride(null);
      setBanner({ type: "success", text: t("seasonal.saveSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const draftStatus = evaluateSeasonalStatus({
    ...form,
    start_date: startInput ? new Date(startInput).toISOString() : null,
    end_date: endInput ? new Date(endInput).toISOString() : null,
  });

  const statusBadgeVariant: Record<typeof runtimeStatus, "teal" | "warning" | "outline"> = {
    active_manual: "teal",
    active_auto: "teal",
    scheduled: "warning",
    expired: "outline",
    disabled: "outline",
  };

  const effectToggleItems: Array<{
    key: keyof Pick<
      SeasonalSettingsInput,
      | "enable_snowfall"
      | "enable_christmas_tree"
      | "enable_santa_claus"
      | "enable_christmas_lights"
      | "enable_christmas_decorations"
      | "enable_new_year_fireworks"
      | "enable_new_year_confetti"
      | "enable_sparkle_effect"
      | "enable_new_year_banner"
    >;
    label: string;
  }> = [
    { key: "enable_snowfall", label: t("seasonal.toggles.snowfall") },
    { key: "enable_christmas_tree", label: t("seasonal.toggles.christmasTree") },
    { key: "enable_santa_claus", label: t("seasonal.toggles.santaClaus") },
    { key: "enable_christmas_lights", label: t("seasonal.toggles.christmasLights") },
    { key: "enable_christmas_decorations", label: t("seasonal.toggles.christmasDecorations") },
    { key: "enable_new_year_fireworks", label: t("seasonal.toggles.newYearFireworks") },
    { key: "enable_new_year_confetti", label: t("seasonal.toggles.newYearConfetti") },
    { key: "enable_sparkle_effect", label: t("seasonal.toggles.sparkleEffect") },
    { key: "enable_new_year_banner", label: t("seasonal.toggles.newYearBanner") },
  ];

  const sliderItems: Array<{
    key: keyof Pick<
      SeasonalSettingsInput,
      | "particle_count"
      | "snowflake_size"
      | "animation_speed"
      | "rotation_speed"
      | "glow_intensity"
      | "firework_intensity"
      | "confetti_intensity"
      | "santa_frequency"
    >;
    label: string;
    min: number;
    max: number;
    suffix: string;
  }> = [
    { key: "particle_count", label: t("seasonal.sliders.particleCount"), min: 10, max: 150, suffix: "" },
    { key: "snowflake_size", label: t("seasonal.sliders.snowflakeSize"), min: 50, max: 160, suffix: "%" },
    { key: "animation_speed", label: t("seasonal.sliders.animationSpeed"), min: 10, max: 100, suffix: "%" },
    { key: "rotation_speed", label: t("seasonal.sliders.rotationSpeed"), min: 0, max: 100, suffix: "%" },
    { key: "glow_intensity", label: t("seasonal.sliders.glowIntensity"), min: 10, max: 100, suffix: "%" },
    { key: "firework_intensity", label: t("seasonal.sliders.fireworkIntensity"), min: 10, max: 100, suffix: "%" },
    { key: "confetti_intensity", label: t("seasonal.sliders.confettiIntensity"), min: 10, max: 100, suffix: "%" },
    { key: "santa_frequency", label: t("seasonal.sliders.santaFrequency"), min: 10, max: 100, suffix: "%" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("seasonal.title")}
        description={t("seasonal.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={statusBadgeVariant[runtimeStatus]}>
              {t(`seasonal.status.${runtimeStatus}`)}
            </Badge>
            <Button
              type="button"
              size="sm"
              variant={isPreviewing ? "navy" : "outline"}
              onClick={() => {
                if (isPreviewing) {
                  setPreviewOverride(null);
                } else {
                  setPreviewOverride({ ...form, is_enabled: true });
                }
              }}
            >
              {isPreviewing ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {isPreviewing ? t("seasonal.stopFullscreenPreview") : t("seasonal.fullscreenPreview")}
            </Button>
          </div>
        }
      />

      <div className="container space-y-6 pb-8">
        {banner && (
          <div
            className={
              banner.type === "success"
                ? "flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800"
                : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            }
          >
            {banner.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{banner.text}</span>
          </div>
        )}

        {/* Interactive Contained Preview Box */}
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-brand-teal" />
                {t("seasonal.previewTitle")}
              </CardTitle>
              <CardDescription>{t("seasonal.previewSubtitle")}</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={previewBoxTheme === "dark" ? "navy" : "outline"}
                onClick={() => setPreviewBoxTheme("dark")}
              >
                <Moon className="h-3.5 w-3.5" />
                Dark
              </Button>
              <Button
                type="button"
                size="sm"
                variant={previewBoxTheme === "light" ? "navy" : "outline"}
                onClick={() => setPreviewBoxTheme("light")}
              >
                <Sun className="h-3.5 w-3.5" />
                Light
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div
              className={`relative h-64 w-full overflow-hidden rounded-2xl border p-6 transition-colors ${
                previewBoxTheme === "dark"
                  ? "border-slate-700 bg-gradient-to-br from-[#0B162C] via-[#102242] to-[#0B1324] text-white"
                  : "border-slate-200 bg-gradient-to-br from-slate-50 via-white to-sky-50/50 text-slate-900"
              }`}
            >
              <SeasonalEffectsOverlay
                contained
                forceTheme={previewBoxTheme}
                overrideSettings={{ ...form, is_enabled: true }}
              />
              <div className="relative z-10 flex h-full flex-col items-center justify-center gap-2 text-center">
                <Badge variant="teal">MyCareerJourney</Badge>
                <h3 className="text-lg font-extrabold">Start From Zero. Grow Into Someone.</h3>
                <p
                  className={`max-w-md text-xs ${
                    previewBoxTheme === "dark" ? "text-slate-300" : "text-slate-600"
                  }`}
                >
                  {t("seasonal.previewCardHint")}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* A. PENGATURAN UTAMA */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Snowflake className="h-4 w-4 text-brand-teal" />
                  {t("seasonal.sectionMain")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-brand-teal/30 bg-brand-teal/5 p-4">
                  <div>
                    <p className="text-sm font-bold text-brand-ink">
                      {t("seasonal.masterToggleLabel")}
                    </p>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      {t("seasonal.masterToggleHint")}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.is_enabled}
                    onChange={(e) => setForm({ ...form, is_enabled: e.target.checked })}
                    className="mt-1 h-5 w-5 shrink-0 rounded border-input accent-brand-teal"
                  />
                </label>

                <div className="space-y-2">
                  <Label>{t("seasonal.themeLabel")}</Label>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(["christmas", "new_year", "christmas_new_year"] as SeasonalThemeType[]).map(
                      (themeOpt) => (
                        <button
                          key={themeOpt}
                          type="button"
                          onClick={() => setForm({ ...form, theme_type: themeOpt })}
                          className={`rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition ${
                            form.theme_type === themeOpt
                              ? "border-brand-teal bg-brand-teal text-white shadow-sm"
                              : "border-border bg-brand-surface text-brand-ink hover:bg-muted"
                          }`}
                        >
                          {t(`seasonal.themes.${themeOpt}`)}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>{t("seasonal.intensityPresetLabel")}</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["low", "medium", "high"] as SeasonalIntensity[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => applyIntensityPreset(lvl)}
                        className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                          form.animation_intensity === lvl
                            ? "border-brand-navy bg-brand-navy text-white"
                            : "border-border bg-brand-surface text-brand-ink hover:bg-muted"
                        }`}
                      >
                        {t(`seasonal.intensity.${lvl}`)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* New Year Banner Text & Year */}
                <div className="grid gap-3 border-t border-border pt-4 sm:grid-cols-3">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label>{t("seasonal.newYearTextLabel")}</Label>
                    <Input
                      value={form.new_year_text}
                      onChange={(e) => setForm({ ...form, new_year_text: e.target.value })}
                      placeholder="Happy New Year"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("seasonal.newYearYearLabel")}</Label>
                    <Input
                      type="number"
                      min={2020}
                      max={2100}
                      value={form.new_year_year}
                      onChange={(e) =>
                        setForm({ ...form, new_year_year: Number(e.target.value) || 2027 })
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* B. PENGATURAN 9 EFEK INDIVIDUAL */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="h-4 w-4 text-brand-purple" />
                  {t("seasonal.sectionEffects")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {effectToggleItems.map((item) => (
                  <label
                    key={item.key}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-border px-3.5 py-2 text-xs font-medium hover:bg-muted/50 sm:text-sm"
                  >
                    <span className="text-brand-ink">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={form[item.key]}
                      onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
                      className="h-4 w-4 rounded border-input accent-brand-teal"
                    />
                  </label>
                ))}
              </CardContent>
            </Card>

            {/* C. PENGATURAN PERIODE & ZONA WAKTU */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Calendar className="h-4 w-4 text-primary" />
                  {t("seasonal.sectionSchedule")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, activation_mode: "manual" })}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      form.activation_mode === "manual"
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "border-border bg-brand-surface text-brand-ink"
                    }`}
                  >
                    {t("seasonal.modes.manual")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, activation_mode: "auto" })}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                      form.activation_mode === "auto"
                        ? "border-brand-teal bg-brand-teal text-white"
                        : "border-border bg-brand-surface text-brand-ink"
                    }`}
                  >
                    {t("seasonal.modes.auto")}
                  </button>
                </div>

                <p className="text-xs text-brand-muted">
                  {form.activation_mode === "manual"
                    ? t("seasonal.manualModeDesc")
                    : t("seasonal.autoModeDesc")}
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{t("seasonal.startDateLabel")}</Label>
                    <Input
                      type="datetime-local"
                      value={startInput}
                      disabled={form.activation_mode === "manual"}
                      onChange={(e) => setStartInput(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("seasonal.endDateLabel")}</Label>
                    <Input
                      type="datetime-local"
                      value={endInput}
                      disabled={form.activation_mode === "manual"}
                      onChange={(e) => setEndInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-brand-muted">
                  <span>
                    {t("seasonal.timezoneLabel")}: <strong className="text-brand-ink">{form.timezone}</strong>
                  </span>
                  <Badge variant={statusBadgeVariant[draftStatus]}>
                    {t(`seasonal.status.${draftStatus}`)}
                  </Badge>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={applyDefaultHolidayPeriod}
                >
                  <Calendar className="h-3.5 w-3.5" />
                  {t("seasonal.presetHolidayDates")}
                </Button>
              </CardContent>
            </Card>

            {/* D. PENGATURAN 8 INTENSITAS TAMPILAN */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sliders className="h-4 w-4 text-brand-teal" />
                  {t("seasonal.sectionDisplay")}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3.5 sm:grid-cols-2">
                {sliderItems.map((sl) => (
                  <div key={sl.key} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{sl.label}</span>
                      <span className="font-bold text-brand-teal">
                        {form[sl.key]}
                        {sl.suffix}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={sl.min}
                      max={sl.max}
                      value={form[sl.key]}
                      onChange={(e) => setForm({ ...form, [sl.key]: Number(e.target.value) })}
                      className="w-full accent-brand-teal"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setForm(settings);
                setStartInput(toLocalDateTimeInput(settings.start_date));
                setEndInput(toLocalDateTimeInput(settings.end_date));
                setPreviewOverride(null);
              }}
            >
              {t("actions.cancel")}
            </Button>
            <Button type="submit" variant="teal" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {t("seasonal.saveApplyButton")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
