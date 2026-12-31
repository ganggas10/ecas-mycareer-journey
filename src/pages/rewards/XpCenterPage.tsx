import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Crown,
  Loader2,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useClaimVerifiedXp,
  useRewardsOverview,
  useUpdateLeaderboardPrivacy,
  useXpLeaderboard,
} from "@/hooks/useRewards";
import { getLevelTierInfo, type XpCenterActivityItem } from "@/services/reward.service";
import { PageHeader } from "@/components/common/PageHeader";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StreakAndQuestsPanel } from "@/components/rewards/StreakAndQuestsPanel";

const CATEGORY_ORDER = [
  "personal_development",
  "learning_journey",
  "project_experience",
  "portfolio_development",
  "career_preparation",
  "community_mentoring",
  "challenges",
];

function getStatusVariant(status: XpCenterActivityItem["status"]): BadgeProps["variant"] {
  switch (status) {
    case "reward_claimed":
      return "teal";
    case "completed":
      return "default";
    case "waiting_approval":
      return "purple";
    case "in_progress":
      return "warning";
    default:
      return "outline";
  }
}

export default function XpCenterPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useRewardsOverview(userId ?? undefined);
  const claimMutation = useClaimVerifiedXp(userId ?? undefined);
  const privacyMutation = useUpdateLeaderboardPrivacy(userId ?? undefined);

  const [leaderboardPeriod, setLeaderboardPeriod] = useState<"weekly" | "monthly">("monthly");
  const { data: leaderboard = [] } = useXpLeaderboard(leaderboardPeriod, Boolean(userId));
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [claimingCode, setClaimingCode] = useState<string | null>(null);

  if (isLoading) return <DashboardSkeleton />;
  if (error || !data) {
    return (
      <div className="container py-12">
        <ErrorState
          message={error instanceof Error ? error.message : t("status.errorGeneric")}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const isId = i18n.language === "id";
  const tierInfo = getLevelTierInfo(data.xpBalance.current_level, data.xpBalance.total_earned);

  const grouped = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    items: data.activities.filter((a) => a.rule.category === cat),
  })).filter((g) => g.items.length > 0);

  const handleClaim = async (item: XpCenterActivityItem) => {
    setBanner(null);
    setClaimingCode(item.rule.activity_code);
    try {
      const res = await claimMutation.mutateAsync({
        activityCode: item.rule.activity_code,
        referenceId: item.claimableRefId,
      });
      if (res?.awarded) {
        setBanner({
          type: "success",
          text: t("rewards.xpCenter.claimedToast", { xp: res.xp_amount ?? item.rule.xp_amount }),
        });
      } else {
        setBanner({ type: "success", text: t("rewards.xpCenter.alreadyClaimed") });
      }
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    } finally {
      setClaimingCode(null);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("rewards.xpCenter.eyebrow")}
        title={t("rewards.xpCenter.title")}
        description={t("rewards.xpCenter.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="teal" size="sm" asChild>
              <Link to="/dashboard/rewards">
                <Coins className="h-4 w-4" />
                {t("nav.myRewards")}
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/dashboard/rewards/exchange">{t("rewards.dashboard.exchangeCta")}</Link>
            </Button>
          </div>
        }
      />

      <div className="container space-y-6 py-8">
        {userId && <StreakAndQuestsPanel userId={userId} />}

        {data.xpBalance.is_frozen && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{t("rewards.frozenBanner")}</p>
          </div>
        )}

        {/* Gamification Level Banner */}
        <Card className="overflow-hidden border-brand-navy/15 bg-gradient-to-r from-brand-navy to-[#1d4c8f] text-white">
          <CardContent className="grid gap-6 p-6 md:grid-cols-12 md:items-center">
            <div className="space-y-2 md:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="border-white/25 bg-white/15 text-teal-200">
                  <Crown className="h-3.5 w-3.5" />
                  {t(`rewards.tiers.${tierInfo.tierKey}`)}
                </Badge>
                <span className="text-xs font-semibold text-white/80">
                  {t("rewards.levelLabel", { level: data.xpBalance.current_level })}
                </span>
              </div>
              <p className="text-2xl font-extrabold sm:text-3xl">
                {data.xpBalance.total_earned.toLocaleString("id-ID")} XP{" "}
                <span className="text-sm font-medium text-teal-200">
                  ({t("rewards.dashboard.availableXp")}:{" "}
                  {data.xpBalance.available_xp.toLocaleString("id-ID")} XP)
                </span>
              </p>
              <div className="max-w-md space-y-1">
                <div className="flex justify-between text-xs text-white/80">
                  <span>
                    {t("rewards.levelLabel", { level: data.xpBalance.current_level })} →{" "}
                    {t("rewards.levelLabel", { level: data.xpBalance.current_level + 1 })}
                  </span>
                  <span>
                    {data.xpBalance.total_earned.toLocaleString("id-ID")} /{" "}
                    {tierInfo.nextLevelXp.toLocaleString("id-ID")} XP
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-brand-teal transition-all"
                    style={{ width: `${tierInfo.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 md:col-span-5 md:justify-end">
              <Button variant="teal" size="sm" asChild>
                <Link to="/dashboard/rewards/exchange">
                  {t("rewards.dashboard.exchangeCta")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>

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

        {/* 7 Categorized XP Activities */}
        <div className="space-y-6">
          {grouped.map((group) => (
            <Card key={group.category}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-brand-navy">
                  {t(`rewards.xpCenter.categories.${group.category}`, {
                    defaultValue: group.category,
                  })}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2">
                {group.items.map((item) => {
                  const title = isId
                    ? item.rule.activity_name
                    : item.rule.activity_name_en || item.rule.activity_name;
                  const desc = isId
                    ? item.rule.description
                    : item.rule.description_en || item.rule.description;
                  const isClaiming =
                    claimingCode === item.rule.activity_code && claimMutation.isPending;

                  return (
                    <div
                      key={item.rule.id}
                      className="flex flex-col justify-between rounded-xl border border-border bg-brand-surface/70 p-4"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="navy">
                            <Sparkles className="h-3 w-3" />+{item.rule.xp_amount} XP
                          </Badge>
                          <Badge variant={getStatusVariant(item.status)}>
                            {t(`rewards.xpCenter.status.${item.status}`)}
                          </Badge>
                        </div>
                        <h3 className="text-sm font-bold text-brand-ink">{title}</h3>
                        <p className="text-xs leading-relaxed text-brand-muted">{desc}</p>
                      </div>

                      <div className="mt-4 space-y-3">
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-brand-teal transition-all"
                            style={{ width: `${item.progressPercent}%` }}
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {item.status === "completed" ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="teal"
                              disabled={isClaiming || data.xpBalance.is_frozen}
                              onClick={() => void handleClaim(item)}
                            >
                              {isClaiming ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  {t("rewards.xpCenter.claiming")}
                                </>
                              ) : (
                                t("rewards.xpCenter.claimButton", { xp: item.rule.xp_amount })
                              )}
                            </Button>
                          ) : (
                            <Button asChild size="sm" variant="outline">
                              <Link to={item.rule.action_route}>
                                {t("rewards.xpCenter.continueButton")}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                          )}
                          {item.claimedCount > 0 && (
                            <span className="text-[11px] font-semibold text-brand-teal">
                              ×{item.claimedCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Gamification: Badges + Privacy-Controlled Leaderboard */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="h-4 w-4 text-brand-teal" />
                {t("rewards.xpCenter.badgesTitle")} ({data.badges.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.badges.length === 0 ? (
                <p className="text-sm text-brand-muted">{t("rewards.xpCenter.noBadgesYet")}</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {data.badges.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-xl border border-teal-200 bg-teal-50/50 p-3.5"
                    >
                      <p className="text-sm font-bold text-brand-navy">
                        {isId ? b.title_id : b.title_en}
                      </p>
                      <p className="mt-1 text-xs text-brand-muted">
                        {isId ? b.description_id : b.description_en}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="h-4 w-4 text-amber-500" />
                {t("rewards.xpCenter.leaderboardTitle")}
              </CardTitle>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={leaderboardPeriod === "weekly" ? "default" : "outline"}
                  onClick={() => setLeaderboardPeriod("weekly")}
                >
                  {t("rewards.xpCenter.leaderboardWeekly")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={leaderboardPeriod === "monthly" ? "default" : "outline"}
                  onClick={() => setLeaderboardPeriod("monthly")}
                >
                  {t("rewards.xpCenter.leaderboardMonthly")}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-start gap-2.5 rounded-xl border border-border bg-brand-surface p-3 text-xs">
                <input
                  type="checkbox"
                  checked={data.xpBalance.show_on_leaderboard}
                  disabled={privacyMutation.isPending}
                  onChange={(e) => void privacyMutation.mutateAsync(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border"
                />
                <div>
                  <p className="font-semibold text-brand-ink">
                    {t("rewards.xpCenter.leaderboardPrivacyLabel")}
                  </p>
                  <p className="text-[11px] text-brand-muted">
                    {t("rewards.xpCenter.leaderboardPrivacyHint")}
                  </p>
                </div>
              </label>

              {leaderboard.length === 0 ? (
                <p className="text-sm text-brand-muted">{t("rewards.xpCenter.leaderboardEmpty")}</p>
              ) : (
                <ul className="space-y-2">
                  {leaderboard.map((entry) => (
                    <li
                      key={`${entry.rank_position}-${entry.display_name}`}
                      className={
                        entry.is_current_user
                          ? "flex items-center justify-between rounded-xl border border-brand-teal bg-teal-50/60 px-3.5 py-2.5 text-xs"
                          : "flex items-center justify-between rounded-xl border border-border bg-white px-3.5 py-2.5 text-xs"
                      }
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-navy text-[11px] font-bold text-white">
                          #{entry.rank_position}
                        </span>
                        <ProfileAvatar
                          src={entry.avatar_url}
                          name={entry.display_name}
                          size="sm"
                        />
                        <div>
                          <p className="font-bold text-brand-ink">{entry.display_name}</p>
                          <p className="text-[11px] text-brand-muted">
                            {t("rewards.levelLabel", { level: entry.current_level })}
                          </p>
                        </div>
                      </div>
                      <Badge variant="teal">
                        {Number(entry.period_xp).toLocaleString("id-ID")} XP
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <p className="text-center text-xs text-brand-muted">{t("rewards.disclaimer")}</p>
      </div>
    </div>
  );
}
