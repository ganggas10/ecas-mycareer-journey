import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Coins,
  FileSpreadsheet,
  Lock,
  Search,
  Settings,
  ShieldAlert,
  SlidersHorizontal,
  Unlock,
  Wallet,
} from "lucide-react";
import {
  useAdminAdjustXp,
  useAdminRewardsOverview,
  useAdminSetRewardFreeze,
} from "@/hooks/useAdminRewards";
import type { AdminUserRewardRow } from "@/services/admin-reward.service";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export default function AdminRewardsPage() {
  const { t, i18n } = useTranslation();
  const { data, isLoading, error, refetch } = useAdminRewardsOverview();
  const adjustXpMutation = useAdminAdjustXp();
  const freezeMutation = useAdminSetRewardFreeze();

  const [search, setSearch] = useState("");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [adjustTarget, setAdjustTarget] = useState<AdminUserRewardRow | null>(null);
  const [xpDeltaInput, setXpDeltaInput] = useState("");
  const [adjustReason, setAdjustReason] = useState("");

  const [freezeTarget, setFreezeTarget] = useState<AdminUserRewardRow | null>(null);
  const [freezeReason, setFreezeReason] = useState("");

  const filteredUsers = useMemo(() => {
    const list = data?.users ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        (u.username ?? "").toLowerCase().includes(q) ||
        u.user_id.toLowerCase().includes(q),
    );
  }, [data?.users, search]);

  if (isLoading) return <LoadingSpinner />;
  if (error || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => void refetch()}
      />
    );
  }

  const locale = i18n.language === "id" ? "id-ID" : "en-US";
  const { stats, recentXpTransactions, recentExchangeTransactions } = data;

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setBanner(null);
    const delta = Math.trunc(Number(xpDeltaInput));
    if (!delta || Number.isNaN(delta)) {
      setBanner({ type: "error", text: t("rewards.admin.xpDeltaLabel") });
      return;
    }
    try {
      await adjustXpMutation.mutateAsync({
        targetUserId: adjustTarget.user_id,
        xpDelta: delta,
        reason: adjustReason,
      });
      setAdjustTarget(null);
      setXpDeltaInput("");
      setAdjustReason("");
      setBanner({ type: "success", text: t("rewards.admin.adjustSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleFreezeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!freezeTarget) return;
    setBanner(null);
    try {
      await freezeMutation.mutateAsync({
        targetUserId: freezeTarget.user_id,
        isFrozen: !freezeTarget.is_frozen,
        reason: freezeReason,
      });
      setFreezeTarget(null);
      setFreezeReason("");
      setBanner({ type: "success", text: t("rewards.admin.freezeSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("rewards.admin.eyebrow")}
        title={t("rewards.admin.overviewTitle")}
        description={t("rewards.admin.overviewSubtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/rewards/withdrawals">
                <Wallet className="h-4 w-4" />
                {t("nav.adminWithdrawals")}
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/rewards/settings">
                <Settings className="h-4 w-4" />
                {t("nav.adminRewardSettings")}
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/rewards/reports">
                <FileSpreadsheet className="h-4 w-4" />
                {t("nav.adminRewardReports")}
              </Link>
            </Button>
          </div>
        }
      />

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

      {/* KPI Grid (100% live DB values) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("rewards.admin.stats.totalXpEarned")}
          value={`${stats.totalXpEarned.toLocaleString("id-ID")} XP`}
          icon={<Coins className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.stats.totalXpRedeemed")}
          value={`${stats.totalXpRedeemed.toLocaleString("id-ID")} XP`}
          icon={<ArrowRightLeft className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.stats.walletAvailable")}
          value={formatCurrency(stats.totalWalletAvailable, "IDR", locale)}
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.stats.walletReserved")}
          value={formatCurrency(stats.totalWalletReserved, "IDR", locale)}
          icon={<Lock className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.stats.lifetimePaid")}
          value={formatCurrency(stats.totalLifetimeWithdrawn, "IDR", locale)}
          icon={<CheckCircle2 className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.stats.pendingWithdrawals")}
          value={`${stats.pendingWithdrawalsCount} (${formatCurrency(stats.pendingWithdrawalsAmount, "IDR", locale)})`}
          icon={<AlertTriangle className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.stats.frozenAccounts")}
          value={stats.frozenAccountsCount}
          icon={<ShieldAlert className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.stats.suspiciousFlags")}
          value={stats.suspiciousAccountsCount}
          icon={<AlertTriangle className="h-5 w-5" />}
        />
      </div>

      {/* User Balances, Manual XP Adjustment & Anti-Fraud Controls */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-brand-navy" />
            {t("rewards.admin.usersSectionTitle")}
          </CardTitle>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("rewards.admin.searchUserPlaceholder")}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {filteredUsers.map((u) => (
              <div
                key={u.user_id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-white p-4 lg:flex-row lg:items-center lg:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-brand-ink">{u.full_name}</span>
                    {u.username && (
                      <span className="text-xs text-brand-muted">@{u.username}</span>
                    )}
                    <Badge variant="outline">Lv {u.current_level}</Badge>
                    {u.is_frozen ? (
                      <Badge variant="destructive">{t("rewards.admin.frozenBadge")}</Badge>
                    ) : (
                      <Badge variant="teal">{t("rewards.admin.activeBadge")}</Badge>
                    )}
                    {u.is_suspicious && !u.is_frozen && (
                      <Badge variant="purple">{t("rewards.admin.suspiciousBadge")}</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-brand-muted">
                    <span>
                      XP: <strong className="text-brand-ink">{u.available_xp.toLocaleString("id-ID")}</strong>{" "}
                      / {u.total_earned.toLocaleString("id-ID")} total
                    </span>
                    <span>
                      Saldo:{" "}
                      <strong className="text-brand-teal">
                        {formatCurrency(u.available_balance, "IDR", locale)}
                      </strong>
                    </span>
                    {u.reserved_balance > 0 && (
                      <span>
                        Reserved: {formatCurrency(u.reserved_balance, "IDR", locale)}
                      </span>
                    )}
                  </div>
                  {u.suspicious_flags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {u.suspicious_flags.map((flag) => (
                        <span
                          key={flag}
                          className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                        >
                          {t(`rewards.admin.flagLabels.${flag}`)}
                          {flag === "frozen" && u.freeze_reason ? `: ${u.freeze_reason}` : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAdjustTarget(u);
                      setXpDeltaInput("");
                      setAdjustReason("");
                    }}
                  >
                    <Coins className="h-3.5 w-3.5" />
                    {t("rewards.admin.adjustXpButton")}
                  </Button>
                  <Button
                    size="sm"
                    variant={u.is_frozen ? "secondary" : "destructive"}
                    onClick={() => {
                      setFreezeTarget(u);
                      setFreezeReason("");
                    }}
                  >
                    {u.is_frozen ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        {t("rewards.admin.unfreezeButton")}
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        {t("rewards.admin.freezeButton")}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Two-column Recent XP Ledger & Exchanges */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("rewards.admin.xpTransactionsTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            {recentXpTransactions.length === 0 ? (
              <p className="text-sm text-brand-muted">{t("rewards.dashboard.noXpHistory")}</p>
            ) : (
              <div className="space-y-2.5">
                {recentXpTransactions.slice(0, 15).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-slate-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-brand-ink">
                        {tx.user_name} · <span className="font-normal">{tx.description}</span>
                      </p>
                      <p className="text-brand-muted">
                        {tx.activity_code} ·{" "}
                        {new Date(tx.created_at).toLocaleString(locale)}
                      </p>
                    </div>
                    <Badge variant={tx.xp_amount >= 0 ? "teal" : "outline"} className="shrink-0">
                      {tx.xp_amount >= 0 ? `+${tx.xp_amount}` : tx.xp_amount} XP
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("rewards.admin.exchangesTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            {recentExchangeTransactions.length === 0 ? (
              <p className="text-sm text-brand-muted">{t("rewards.dashboard.noExchangeHistory")}</p>
            ) : (
              <div className="space-y-2.5">
                {recentExchangeTransactions.slice(0, 15).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-slate-50/60 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-brand-ink">{tx.user_name}</p>
                      <p className="truncate text-brand-muted">{tx.description}</p>
                      <p className="text-[11px] text-brand-muted">
                        {new Date(tx.created_at).toLocaleString(locale)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-brand-teal">
                        {formatCurrency(Number(tx.amount), "IDR", locale)}
                      </p>
                      {tx.xp_spent && (
                        <p className="text-[11px] text-brand-muted">
                          -{tx.xp_spent.toLocaleString("id-ID")} XP
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Adjust XP Dialog */}
      <Dialog open={Boolean(adjustTarget)} onOpenChange={(open) => !open && setAdjustTarget(null)}>
        <DialogContent>
          <DialogTitle>{t("rewards.admin.adjustModalTitle")}</DialogTitle>
          <DialogDescription>
            {adjustTarget?.full_name} — {t("rewards.admin.adjustModalDesc")}
          </DialogDescription>
          <form onSubmit={handleAdjustSubmit} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="xp-delta">{t("rewards.admin.xpDeltaLabel")}</Label>
              <Input
                id="xp-delta"
                type="number"
                required
                value={xpDeltaInput}
                onChange={(e) => setXpDeltaInput(e.target.value)}
                placeholder="100"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="adjust-reason">{t("rewards.admin.reasonLabel")}</Label>
              <Input
                id="adjust-reason"
                required
                minLength={3}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder={t("rewards.admin.reasonPlaceholder")}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAdjustTarget(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" disabled={adjustXpMutation.isPending}>
                {t("actions.confirm")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Freeze / Unfreeze Dialog */}
      <Dialog open={Boolean(freezeTarget)} onOpenChange={(open) => !open && setFreezeTarget(null)}>
        <DialogContent>
          <DialogTitle>{t("rewards.admin.freezeModalTitle")}</DialogTitle>
          <DialogDescription>
            {freezeTarget?.full_name} —{" "}
            {freezeTarget?.is_frozen
              ? t("rewards.admin.unfreezeButton")
              : t("rewards.admin.freezeButton")}
          </DialogDescription>
          <form onSubmit={handleFreezeSubmit} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="freeze-reason">{t("rewards.admin.reasonLabel")}</Label>
              <Input
                id="freeze-reason"
                required
                minLength={3}
                value={freezeReason}
                onChange={(e) => setFreezeReason(e.target.value)}
                placeholder={t("rewards.admin.reasonPlaceholder")}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setFreezeTarget(null)}>
                {t("actions.cancel")}
              </Button>
              <Button
                type="submit"
                variant={freezeTarget?.is_frozen ? "default" : "destructive"}
                disabled={freezeMutation.isPending}
              >
                {t("actions.confirm")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
