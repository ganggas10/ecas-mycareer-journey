import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  Flame,
  Loader2,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { streakService, type WeeklyQuestItem } from "@/services/streak.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const QUEST_ROUTES: Record<WeeklyQuestItem["code"], string> = {
  weekly_lessons_3: "/dashboard/learning",
  weekly_assessment_1: "/dashboard/assessment",
  weekly_project_1: "/dashboard/projects",
  weekly_job_apply_1: "/dashboard/career",
};

interface StreakAndQuestsPanelProps {
  userId: string;
}

export function StreakAndQuestsPanel({ userId }: StreakAndQuestsPanelProps) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const [claimingCode, setClaimingCode] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["streak-and-quests", userId],
    queryFn: () => streakService.getMyStreakAndQuests(),
    enabled: Boolean(userId),
  });

  const checkinMut = useMutation({
    mutationFn: () => streakService.recordDailyCheckin(),
    onSuccess: (res) => {
      if (res.awarded_xp > 0) {
        setNotice(
          t("streak.checkinAwarded", {
            xp: res.awarded_xp,
            days: res.current_streak,
          }),
        );
      }
      void qc.invalidateQueries({ queryKey: ["streak-and-quests", userId] });
      void qc.invalidateQueries({ queryKey: ["rewards-overview", userId] });
    },
  });

  const claimQuestMut = useMutation({
    mutationFn: (code: WeeklyQuestItem["code"]) => streakService.claimWeeklyQuest(code),
    onSuccess: (res) => {
      if (res.awarded) {
        setNotice(t("streak.questClaimed", { xp: res.xp_amount }));
      }
      void qc.invalidateQueries({ queryKey: ["streak-and-quests", userId] });
      void qc.invalidateQueries({ queryKey: ["rewards-overview", userId] });
    },
  });

  if (isLoading || !data) return null;

  return (
    <div className="space-y-4">
      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Daily Learning Streak Card */}
        <Card className="overflow-hidden border-2 border-amber-300/60 bg-gradient-to-br from-brand-navy to-slate-900 text-white lg:col-span-4">
          <CardContent className="flex h-full flex-col justify-between space-y-4 p-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Badge className="border-amber-400/40 bg-amber-400/20 text-amber-200">
                  <Flame className="h-3.5 w-3.5" />
                  {t("streak.dailyBadge")}
                </Badge>
                <span className="font-mono text-xs text-slate-300">{data.week_key}</span>
              </div>
              <div className="pt-2">
                <p className="text-4xl font-extrabold text-amber-300">
                  {data.streak.current_streak}{" "}
                  <span className="text-base font-semibold text-white">
                    {t("streak.daysUnit")}
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  {t("streak.longestLabel", {
                    longest: data.streak.longest_streak,
                    total: data.streak.total_active_days,
                  })}
                </p>
              </div>
            </div>

            {data.streak.checked_in_today ? (
              <div className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-400/40 bg-teal-500/20 px-4 py-2.5 text-xs font-bold text-teal-200">
                <CheckCircle2 className="h-4 w-4" />
                {t("streak.checkedInToday")}
              </div>
            ) : (
              <Button
                type="button"
                variant="teal"
                className="w-full"
                disabled={checkinMut.isPending}
                onClick={() => void checkinMut.mutateAsync()}
              >
                {checkinMut.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {t("streak.checkinButton")}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Weekly Quests Card */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Target className="h-5 w-5 text-brand-teal" />
              {t("streak.weeklyQuestsTitle")}
            </CardTitle>
            <Badge variant="outline">{data.week_key}</Badge>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {data.quests.map((q) => {
              const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
              const canClaim = !q.claimed && q.progress >= q.target;

              return (
                <div
                  key={q.code}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-brand-surface/50 p-3.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-brand-navy">
                        {t(`streak.quests.${q.code}.title`)}
                      </p>
                      <Badge variant={q.claimed ? "teal" : "navy"} className="text-[10px]">
                        +{q.xp_reward} XP
                      </Badge>
                    </div>
                    <p className="text-[11px] text-brand-muted">
                      {t(`streak.quests.${q.code}.desc`)}
                    </p>
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[10px] font-semibold text-brand-muted">
                        <span>
                          {Math.min(q.progress, q.target)} / {q.target}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                        <div
                          className="h-full rounded-full bg-brand-teal transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {q.claimed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-teal">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t("streak.claimedLabel")}
                    </span>
                  ) : canClaim ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="teal"
                      disabled={claimingCode === q.code && claimQuestMut.isPending}
                      onClick={async () => {
                        setClaimingCode(q.code);
                        try {
                          await claimQuestMut.mutateAsync(q.code);
                        } finally {
                          setClaimingCode(null);
                        }
                      }}
                    >
                      {claimingCode === q.code && claimQuestMut.isPending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trophy className="h-3.5 w-3.5" />
                      )}
                      {t("streak.claimQuestButton", { xp: q.xp_reward })}
                    </Button>
                  ) : (
                    <Button size="sm" variant="outline" asChild>
                      <Link to={QUEST_ROUTES[q.code]}>{t("streak.goToActivityButton")}</Link>
                    </Button>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
