import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, Bell, CheckCircle2, Clock, Loader2, Save } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { useUpdateUserSettings } from "@/hooks/useSettings";
import {
  NOTIFICATION_CATEGORIES,
  normalizeNotificationPrefs,
  type NotificationCategoryKey,
  type NotificationChannelPrefs,
  type UserSettingsRow,
} from "@/services/settings.service";
import type { Json } from "@/types/database";

interface NotificationsSettingsSectionProps {
  settings: UserSettingsRow;
}

export function NotificationsSettingsSection({ settings }: NotificationsSettingsSectionProps) {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const updateSettings = useUpdateUserSettings(userId ?? undefined);

  const [prefs, setPrefs] = useState(() =>
    normalizeNotificationPrefs(settings.notification_preferences),
  );
  const [frequency, setFrequency] = useState(settings.notification_frequency);
  const [quietEnabled, setQuietEnabled] = useState(settings.quiet_hours_enabled);
  const [quietStart, setQuietStart] = useState(settings.quiet_hours_start);
  const [quietEnd, setQuietEnd] = useState(settings.quiet_hours_end);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const pushSupported = typeof window !== "undefined" && "Notification" in window;

  const toggleChannel = (
    cat: NotificationCategoryKey,
    channel: keyof NotificationChannelPrefs,
  ) => {
    setPrefs((prev) => ({
      ...prev,
      [cat]: { ...prev[cat], [channel]: !prev[cat][channel] },
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await updateSettings.mutateAsync({
        notification_preferences: prefs as unknown as Json,
        notification_frequency: frequency,
        quiet_hours_enabled: quietEnabled,
        quiet_hours_start: quietStart,
        quiet_hours_end: quietEnd,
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

      {/* 9-Category Channel Matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4 text-brand-teal" />
            {t("settingsCenter.notifications.matrixTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.notifications.matrixDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Mobile-First Stacked Cards (< 640px) — Zero Horizontal Scroll */}
          <div className="space-y-3 sm:hidden">
            {NOTIFICATION_CATEGORIES.map((cat) => (
              <div
                key={cat}
                className="space-y-2.5 rounded-xl border border-border bg-brand-surface p-3.5"
              >
                <p className="text-xs font-bold text-brand-ink">
                  {t(`settingsCenter.notifications.categories.${cat}`)}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: "in_app", label: t("settingsCenter.notifications.colInApp") },
                      { key: "email", label: t("settingsCenter.notifications.colEmail") },
                      { key: "push", label: t("settingsCenter.notifications.colPush") },
                    ] as const
                  ).map((ch) => (
                    <label
                      key={ch.key}
                      className="flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-2 py-1.5 text-[11px] font-medium text-brand-ink"
                    >
                      <input
                        type="checkbox"
                        checked={prefs[cat][ch.key]}
                        disabled={ch.key === "push" && !pushSupported}
                        onChange={() => toggleChannel(cat, ch.key)}
                        className="h-4 w-4 shrink-0"
                      />
                      <span className="truncate">{ch.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Tablet & Desktop Table (>= 640px) */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-brand-muted">
                  <th className="py-2.5 pr-4 font-semibold">
                    {t("settingsCenter.notifications.colCategory")}
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    {t("settingsCenter.notifications.colInApp")}
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    {t("settingsCenter.notifications.colEmail")}
                  </th>
                  <th className="px-3 py-2.5 text-center font-semibold">
                    {t("settingsCenter.notifications.colPush")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {NOTIFICATION_CATEGORIES.map((cat) => (
                  <tr key={cat}>
                    <td className="py-3 pr-4 font-medium text-brand-ink">
                      {t(`settingsCenter.notifications.categories.${cat}`)}
                    </td>
                    {(["in_app", "email", "push"] as const).map((channel) => (
                      <td key={channel} className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          checked={prefs[cat][channel]}
                          disabled={channel === "push" && !pushSupported}
                          onChange={() => toggleChannel(cat, channel)}
                          aria-label={`${cat} ${channel}`}
                          className="h-4 w-4 cursor-pointer"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-brand-muted">
            {t("settingsCenter.notifications.pushUnsupportedHint")}
          </p>
        </CardContent>
      </Card>

      {/* Frequency & Quiet Hours */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="h-4 w-4 text-brand-navy" />
            {t("settingsCenter.notifications.scheduleTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="max-w-sm space-y-1.5">
            <Label htmlFor="notif-freq">{t("settingsCenter.notifications.frequencyLabel")}</Label>
            <select
              id="notif-freq"
              value={frequency}
              onChange={(e) =>
                setFrequency(e.target.value as UserSettingsRow["notification_frequency"])
              }
              className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
            >
              {(["instant", "daily_digest", "weekly_digest"] as const).map((f) => (
                <option key={f} value={f}>
                  {t(`settingsCenter.notifications.frequencies.${f}`)}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-border bg-brand-surface p-3.5 text-xs text-brand-ink">
            <input
              type="checkbox"
              checked={quietEnabled}
              onChange={(e) => setQuietEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4"
            />
            <span className="font-medium">{t("settingsCenter.notifications.quietHoursToggle")}</span>
          </label>

          {quietEnabled && (
            <div className="grid max-w-md gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="quiet-start">{t("settingsCenter.notifications.quietStart")}</Label>
                <Input
                  id="quiet-start"
                  type="time"
                  value={quietStart}
                  onChange={(e) => setQuietStart(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quiet-end">{t("settingsCenter.notifications.quietEnd")}</Label>
                <Input
                  id="quiet-end"
                  type="time"
                  value={quietEnd}
                  onChange={(e) => setQuietEnd(e.target.value)}
                />
              </div>
            </div>
          )}

          <Button type="submit" variant="teal" disabled={updateSettings.isPending}>
            {updateSettings.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {t("settingsCenter.notifications.saveNotifButton")}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
