import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowRightLeft,
  Clock,
  Coins,
  Crown,
  History,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/hooks/ThemeContext";
import { useRewardsOverview } from "@/hooks/useRewards";
import { getLevelTierInfo } from "@/services/reward.service";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function RewardsDashboardPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const { data, isLoading, error, refetch } = useRewardsOverview(userId ?? undefined);
  const [chartRange, setChartRange] = useState<"weekly" | "monthly">("weekly");

  const isId = i18n.language === "id";
  const locale = isId ? "id-ID" : "en-US";

  const chartData = useMemo(() => {
    if (!data) return [];
    const earns = data.xpTransactions.filter(
      (tx) => tx.transaction_type === "earn" && tx.status === "approved",
    );

    if (chartRange === "weekly") {
      const days: Array<{ key: string; label: string; xp: number }> = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString(locale, { weekday: "short", day: "numeric" });
        days.push({ key, label, xp: 0 });
      }
      const byDay = new Map(days.map((d) => [d.key, d]));
      for (const tx of earns) {
        const key = tx.created_at.slice(0, 10);
        const bucket = byDay.get(key);
        if (bucket) bucket.xp += tx.xp_amount;
      }
      return days;
    }

    // Monthly: 4 rolling 7-day buckets
    const weeks: Array<{ label: string; xp: number }> = [
      { label: "W-3", xp: 0 },
      { label: "W-2", xp: 0 },
      { label: "W-1", xp: 0 },
      { label: isId ? "Minggu Ini" : "This Week", xp: 0 },
    ];
    const nowMs = Date.now();
    for (const tx of earns) {
      const ageDays = Math.floor((nowMs - new Date(tx.created_at).getTime()) / 86400000);
      if (ageDays >= 0 && ageDays < 28) {
        const idx = 3 - Math.floor(ageDays / 7);
        if (weeks[idx]) weeks[idx].xp += tx.xp_amount;
      }
    }
    return weeks;
  }, [data, chartRange, locale, isId]);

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

  const tierInfo = getLevelTierInfo(data.xpBalance.current_level, data.xpBalance.total_earned);
  const exchanges = data.rewardTransactions.filter((tx) => tx.transaction_type === "xp_exchange");

  return (
    <div>
      <PageHeader
        eyebrow={t("rewards.dashboard.eyebrow")}
        title={t("rewards.dashboard.title")}
        description={t("rewards.dashboard.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="teal" size="sm" asChild>
              <Link to="/dashboard/rewards/exchange">
                <ArrowRightLeft className="h-4 w-4" />
                {t("rewards.dashboard.exchangeCta")}
              </Link>
            </Button>
            <Button variant="navy" size="sm" asChild>
              <Link to="/dashboard/rewards/withdraw">
                <Wallet className="h-4 w-4" />
                {t("rewards.dashboard.withdrawCta")}
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/dashboard/rewards/transactions">
                <History className="h-4 w-4" />
                {t("rewards.dashboard.historyCta")}
              </Link>
            </Button>
          </div>
        }
      />

      <div className="container space-y-6 py-8">
        {data.xpBalance.is_frozen && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{t("rewards.frozenBanner")}</p>
          </div>
        )}

        {/* 6 Required Balance Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard
            label={t("rewards.dashboard.totalXpEarned")}
            value={`${data.xpBalance.total_earned.toLocaleString("id-ID")} XP`}
            subtitle={`${t("rewards.levelLabel", { level: data.xpBalance.current_level })} · ${t(`rewards.tiers.${tierInfo.tierKey}`)}`}
            icon={<Crown className="h-4 w-4" />}
          />
          <StatCard
            label={t("rewards.dashboard.availableXp")}
            value={`${data.xpBalance.available_xp.toLocaleString("id-ID")} XP`}
            subtitle={t("rewards.dashboard.exchangeCta")}
            icon={<Sparkles className="h-4 w-4" />}
          />
          <StatCard
            label={t("rewards.dashboard.redeemedXp")}
            value={`${data.xpBalance.redeemed_xp.toLocaleString("id-ID")} XP`}
            icon={<ArrowRightLeft className="h-4 w-4" />}
          />
          <StatCard
            label={t("rewards.dashboard.availableBalance")}
            value={formatCurrency(data.wallet.available_balance, "IDR", locale)}
            icon={<Wallet className="h-4 w-4" />}
          />
          <StatCard
            label={t("rewards.dashboard.lifetimeWithdrawn")}
            value={formatCurrency(data.wallet.lifetime_withdrawn, "IDR", locale)}
            icon={<Coins className="h-4 w-4" />}
          />
          <StatCard
            label={t("rewards.dashboard.reservedBalance")}
            value={formatCurrency(data.wallet.reserved_balance, "IDR", locale)}
            icon={<Clock className="h-4 w-4" />}
          />
        </div>

        {/* Weekly / Monthly XP Growth Chart */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-brand-teal" />
              {t("rewards.dashboard.chartTitle")}
            </CardTitle>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="sm"
                variant={chartRange === "weekly" ? "default" : "outline"}
                onClick={() => setChartRange("weekly")}
              >
                {t("rewards.dashboard.chartWeekly")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={chartRange === "monthly" ? "default" : "outline"}
                onClick={() => setChartRange("monthly")}
              >
                {t("rewards.dashboard.chartMonthly")}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {data.xpTransactions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-brand-surface p-8 text-center">
                <p className="text-xs text-brand-muted">{t("rewards.dashboard.chartEmpty")}</p>
                <Button asChild size="sm" variant="navy" className="mt-3">
                  <Link to="/dashboard/xp-center">{t("rewards.dashboard.xpCenterCta")}</Link>
                </Button>
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#26354D" : "#CBD5E1"} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: isDark ? "#CBD5E1" : "#334155" }}
                    />
                    <YAxis tick={{ fontSize: 11, fill: isDark ? "#CBD5E1" : "#334155" }} />
                    <Tooltip
                      formatter={(val) => [`${val} XP`, "XP"]}
                      contentStyle={{
                        borderRadius: "10px",
                        backgroundColor: isDark ? "#121B2E" : "#FFFFFF",
                        borderColor: isDark ? "#334563" : "#E2E8F0",
                        color: isDark ? "#F8FAFC" : "#172033",
                        fontSize: "12px",
                      }}
                      labelStyle={{ color: isDark ? "#F8FAFC" : "#172033", fontWeight: 600 }}
                      itemStyle={{ color: isDark ? "#60A5FA" : "#2563EB" }}
                    />
                    <Bar
                      dataKey="xp"
                      fill={isDark ? "#60A5FA" : "#2563EB"}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={44}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent XP History + Exchange History */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">{t("rewards.dashboard.xpHistoryTitle")}</CardTitle>
              <Button asChild size="sm" variant="ghost">
                <Link to="/dashboard/rewards/transactions">{t("actions.viewAll")}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {data.xpTransactions.length === 0 ? (
                <p className="text-sm text-brand-muted">{t("rewards.dashboard.noXpHistory")}</p>
              ) : (
                <ul className="space-y-2.5">
                  {data.xpTransactions.slice(0, 6).map((tx) => (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-brand-surface/70 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-brand-ink">{tx.description}</p>
                        <p className="text-[11px] text-brand-muted">
                          {new Date(tx.created_at).toLocaleDateString(locale)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={
                            tx.xp_amount > 0
                              ? "font-bold text-brand-teal"
                              : "font-bold text-brand-purple"
                          }
                        >
                          {tx.xp_amount > 0 ? `+${tx.xp_amount}` : tx.xp_amount} XP
                        </span>
                        <Badge variant={tx.status === "approved" ? "teal" : "warning"}>
                          {t(`rewards.transactions.txStatuses.${tx.status}`, {
                            defaultValue: tx.status,
                          })}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-base">
                {t("rewards.dashboard.exchangeHistoryTitle")}
              </CardTitle>
              <Button asChild size="sm" variant="ghost">
                <Link to="/dashboard/rewards/exchange">{t("rewards.dashboard.exchangeCta")}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {exchanges.length === 0 ? (
                <p className="text-sm text-brand-muted">
                  {t("rewards.dashboard.noExchangeHistory")}
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {exchanges.slice(0, 6).map((tx) => (
                    <li
                      key={tx.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border bg-brand-surface/70 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-brand-ink">
                          {tx.xp_spent?.toLocaleString("id-ID")} XP →{" "}
                          {formatCurrency(Number(tx.amount), "IDR", locale)}
                        </p>
                        {tx.rate_xp_snapshot && tx.rate_rupiah_snapshot && (
                          <p className="text-[11px] text-brand-muted">
                            {t("rewards.dashboard.rateUsed", {
                              xp: tx.rate_xp_snapshot.toLocaleString("id-ID"),
                              rupiah: formatCurrency(Number(tx.rate_rupiah_snapshot), "IDR", locale),
                            })}
                          </p>
                        )}
                      </div>
                      <Badge variant="teal">
                        {t(`rewards.transactions.txStatuses.${tx.status}`, {
                          defaultValue: tx.status,
                        })}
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
