import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, BookOpen, CheckCircle2, Compass, Loader2, Save, Sparkles } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import {
  useSaveUserInterests,
  useUpdateUserSettings,
  useUserInterests,
} from "@/hooks/useSettings";
import { normalizeTargetSkills, type UserSettingsRow } from "@/services/settings.service";
import { cn } from "@/lib/utils";

const CAREER_INTEREST_OPTIONS = [
  "Technology",
  "Design",
  "Marketing",
  "Business",
  "Finance",
  "Communication",
  "Education",
  "Data Analytics",
] as const;

interface LearningSettingsSectionProps {
  settings: UserSettingsRow;
}

export function LearningSettingsSection({ settings }: LearningSettingsSectionProps) {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { data: savedInterests = [] } = useUserInterests(userId ?? undefined);
  const updateSettings = useUpdateUserSettings(userId ?? undefined);
  const saveInterests = useSaveUserInterests(userId ?? undefined);

  const [dailyMinutes, setDailyMinutes] = useState(String(settings.daily_learning_minutes));
  const [weeklyDays, setWeeklyDays] = useState(String(settings.weekly_learning_days));
  const [reminderTime, setReminderTime] = useState(settings.reminder_time);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [skillsInput, setSkillsInput] = useState(
    normalizeTargetSkills(settings.target_skills).join(", "),
  );
  const [learningStyle, setLearningStyle] = useState(settings.learning_style);
  const [recommendationMode, setRecommendationMode] = useState(settings.course_recommendation_mode);
  const [roadmapPace, setRoadmapPace] = useState(settings.roadmap_pace);
  const [roadmapAutoSync, setRoadmapAutoSync] = useState(settings.roadmap_auto_sync);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    setSelectedInterests(savedInterests);
  }, [savedInterests]);

  const toggleInterest = (interest: string) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((i) => i !== interest) : [...prev, interest],
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    const parsedSkills = skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await Promise.all([
        updateSettings.mutateAsync({
          daily_learning_minutes: Math.min(480, Math.max(5, Number(dailyMinutes) || 30)),
          weekly_learning_days: Math.min(7, Math.max(1, Number(weeklyDays) || 5)),
          reminder_time: reminderTime || "19:00",
          target_skills: parsedSkills,
          learning_style: learningStyle,
          course_recommendation_mode: recommendationMode,
          roadmap_pace: roadmapPace,
          roadmap_auto_sync: roadmapAutoSync,
        }),
        saveInterests.mutateAsync(selectedInterests),
      ]);
      setBanner({ type: "success", text: t("settingsCenter.savedBanner") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    }
  };

  const busy = updateSettings.isPending || saveInterests.isPending;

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

      {/* Daily / Weekly Targets & Reminder */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-4 w-4 text-brand-teal" />
            {t("settingsCenter.learning.goalsTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.learning.goalsDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="learn-daily">{t("settingsCenter.learning.dailyMinutes")}</Label>
            <Input
              id="learn-daily"
              type="number"
              min={5}
              max={480}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="learn-weekly">{t("settingsCenter.learning.weeklyDays")}</Label>
            <Input
              id="learn-weekly"
              type="number"
              min={1}
              max={7}
              value={weeklyDays}
              onChange={(e) => setWeeklyDays(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="learn-reminder">{t("settingsCenter.learning.reminderTime")}</Label>
            <Input
              id="learn-reminder"
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Career Interests & Target Skills */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-brand-purple" />
            {t("settingsCenter.learning.interestsTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.learning.interestsDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {CAREER_INTEREST_OPTIONS.map((interest) => {
              const active = selectedInterests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleInterest(interest)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                    active
                      ? "border-brand-teal bg-brand-teal text-white"
                      : "border-border bg-card text-brand-muted hover:bg-muted hover:text-brand-ink",
                  )}
                >
                  {interest}
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="learn-skills">{t("settingsCenter.learning.targetSkillsLabel")}</Label>
            <Input
              id="learn-skills"
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              placeholder={t("settingsCenter.learning.targetSkillsPlaceholder")}
            />
          </div>
        </CardContent>
      </Card>

      {/* Learning Style, Course Recommendations & Roadmap Pace */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Compass className="h-4 w-4 text-brand-navy" />
            {t("settingsCenter.learning.prefsTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="learn-style">{t("settingsCenter.learning.learningStyleLabel")}</Label>
              <select
                id="learn-style"
                value={learningStyle}
                onChange={(e) =>
                  setLearningStyle(e.target.value as UserSettingsRow["learning_style"])
                }
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
              >
                {(["video", "reading", "project", "mixed"] as const).map((k) => (
                  <option key={k} value={k}>
                    {t(`settingsCenter.learning.styles.${k}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="learn-rec">{t("settingsCenter.learning.recommendationLabel")}</Label>
              <select
                id="learn-rec"
                value={recommendationMode}
                onChange={(e) =>
                  setRecommendationMode(
                    e.target.value as UserSettingsRow["course_recommendation_mode"],
                  )
                }
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
              >
                {(["balanced", "beginner_first", "career_focused", "project_heavy"] as const).map(
                  (k) => (
                    <option key={k} value={k}>
                      {t(`settingsCenter.learning.recommendations.${k}`)}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="learn-pace">{t("settingsCenter.learning.roadmapPaceLabel")}</Label>
              <select
                id="learn-pace"
                value={roadmapPace}
                onChange={(e) =>
                  setRoadmapPace(e.target.value as UserSettingsRow["roadmap_pace"])
                }
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
              >
                {(["relaxed", "steady", "intensive"] as const).map((k) => (
                  <option key={k} value={k}>
                    {t(`settingsCenter.learning.paces.${k}`)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-border bg-brand-surface p-3.5 text-xs text-brand-ink">
            <input
              type="checkbox"
              checked={roadmapAutoSync}
              onChange={(e) => setRoadmapAutoSync(e.target.checked)}
              className="mt-0.5 h-4 w-4"
            />
            <span className="font-medium">{t("settingsCenter.learning.roadmapAutoSync")}</span>
          </label>

          <Button type="submit" variant="teal" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {t("settingsCenter.learning.saveLearningButton")}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
