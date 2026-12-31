import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRightLeft, CheckCircle2, Coins, Save, Settings } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useAdminRewardSettings,
  usePublishExchangeRate,
  useUpdateRewardSettings,
  useUpdateXpRule,
} from "@/hooks/useAdminRewards";
import type { XpRuleRow } from "@/services/admin-reward.service";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface RuleDraft {
  xpAmount: string;
  maxAwards: string;
  frequency: string;
  isActive: boolean;
  reason: string;
}

export default function AdminRewardSettingsPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useAdminRewardSettings();
  const updateRuleMutation = useUpdateXpRule();
  const publishRateMutation = usePublishExchangeRate();
  const updateSettingsMutation = useUpdateRewardSettings();

  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [ruleDrafts, setRuleDrafts] = useState<Record<string, RuleDraft>>({});

  // New exchange rate form
  const [rateXp, setRateXp] = useState("1000");
  const [rateRupiah, setRateRupiah] = useState("10000");
  const [rateEffective, setRateEffective] = useState(() => new Date().toISOString().slice(0, 16));
  const [rateReason, setRateReason] = useState("");

  // Global settings form
  const [minExchangeXp, setMinExchangeXp] = useState("5000");
  const [minWithdraw, setMinWithdraw] = useState("25000");
  const [maxDaily, setMaxDaily] = useState("1000000");
  const [maxMonthly, setMaxMonthly] = useState("5000000");
  const [adminFee, setAdminFee] = useState("2500");
  const [etaDays, setEtaDays] = useState("1-3 hari kerja");
  const [payoutMode, setPayoutMode] = useState<"manual" | "provider_sandbox" | "provider_live">(
    "manual",
  );
  const [settingsReason, setSettingsReason] = useState("");

  useEffect(() => {
    if (!data) return;
    const nextDrafts: Record<string, RuleDraft> = {};
    for (const r of data.rules) {
      nextDrafts[r.id] = {
        xpAmount: String(r.xp_amount),
        maxAwards: r.max_awards === null ? "" : String(r.max_awards),
        frequency: r.frequency,
        isActive: r.is_active,
        reason: "",
      };
    }
    setRuleDrafts(nextDrafts);

    if (data.settings) {
      setMinExchangeXp(String(data.settings.min_exchange_xp));
      setMinWithdraw(String(data.settings.min_withdrawal_amount));
      setMaxDaily(String(data.settings.max_daily_withdrawal));
      setMaxMonthly(String(data.settings.max_monthly_withdrawal));
      setAdminFee(String(data.settings.admin_fee));
      setEtaDays(data.settings.estimated_payout_days);
      setPayoutMode(data.settings.payout_mode);
    }
  }, [data]);

  if (isLoading) return <LoadingSpinner />;
  if (error || !data) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => void refetch()}
      />
    );
  }

  const isId = i18n.language === "id";
  const locale = isId ? "id-ID" : "en-US";

  const handleSaveRule = async (rule: XpRuleRow) => {
    if (!userId) return;
    const draft = ruleDrafts[rule.id];
    if (!draft) return;
    setBanner(null);
    try {
      await updateRuleMutation.mutateAsync({
        adminId: userId,
        rule,
        xpAmount: Math.max(0, Math.trunc(Number(draft.xpAmount) || 0)),
        maxAwards: draft.maxAwards.trim() === "" ? null : Math.max(1, Math.trunc(Number(draft.maxAwards))),
        frequency: draft.frequency,
        isActive: draft.isActive,
        reason: draft.reason,
      });
      setRuleDrafts((prev) => ({
        ...prev,
        [rule.id]: { ...prev[rule.id], reason: "" },
      }));
      setBanner({ type: "success", text: t("rewards.admin.ruleSaved") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handlePublishRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setBanner(null);
    try {
      await publishRateMutation.mutateAsync({
        adminId: userId,
        xpAmount: Math.trunc(Number(rateXp)),
        rupiahAmount: Number(rateRupiah),
        effectiveFrom: rateEffective,
        reason: rateReason,
      });
      setRateReason("");
      setBanner({ type: "success", text: t("rewards.admin.ratePublished") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !data.settings) return;
    setBanner(null);
    try {
      await updateSettingsMutation.mutateAsync({
        adminId: userId,
        previous: data.settings,
        updates: {
          min_exchange_xp: Math.max(1, Math.trunc(Number(minExchangeXp))),
          min_withdrawal_amount: Math.max(1000, Number(minWithdraw)),
          max_daily_withdrawal: Math.max(1000, Number(maxDaily)),
          max_monthly_withdrawal: Math.max(1000, Number(maxMonthly)),
          admin_fee: Math.max(0, Number(adminFee)),
          estimated_payout_days: etaDays.trim(),
          payout_mode: payoutMode,
        },
        reason: settingsReason,
      });
      setSettingsReason("");
      setBanner({ type: "success", text: t("rewards.admin.settingsSaved") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const configurableRules = data.rules.filter(
    (r) => !["xp_redemption", "admin_adjustment"].includes(r.activity_code),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("rewards.admin.eyebrow")}
        title={t("rewards.admin.settingsTitle")}
        description={t("rewards.admin.settingsSubtitle")}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/rewards">
              <ArrowLeft className="h-4 w-4" />
              {t("nav.adminRewards")}
            </Link>
          </Button>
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

      {/* 1. Exchange Rates & Global Limits side by side */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-brand-teal" />
              {t("rewards.admin.ratesSectionTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-brand-muted">
              {t("rewards.admin.ratesWarning")}
            </p>
            <form onSubmit={handlePublishRate} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="rate-xp">{t("rewards.admin.newRateXpLabel")}</Label>
                  <Input
                    id="rate-xp"
                    type="number"
                    min={1}
                    required
                    value={rateXp}
                    onChange={(e) => setRateXp(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="rate-rp">{t("rewards.admin.newRateRupiahLabel")}</Label>
                  <Input
                    id="rate-rp"
                    type="number"
                    min={1}
                    required
                    value={rateRupiah}
                    onChange={(e) => setRateRupiah(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label htmlFor="rate-eff">{t("rewards.admin.effectiveFromLabel")}</Label>
                <Input
                  id="rate-eff"
                  type="datetime-local"
                  required
                  value={rateEffective}
                  onChange={(e) => setRateEffective(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rate-reason">{t("rewards.admin.reasonLabel")}</Label>
                <Input
                  id="rate-reason"
                  required
                  minLength={3}
                  value={rateReason}
                  onChange={(e) => setRateReason(e.target.value)}
                  placeholder={t("rewards.admin.reasonPlaceholder")}
                />
              </div>
              <Button type="submit" disabled={publishRateMutation.isPending}>
                <Save className="h-4 w-4" />
                {t("rewards.admin.publishRateButton")}
              </Button>
            </form>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                {t("rewards.admin.rateHistoryTitle")}
              </p>
              {data.rates.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-brand-ink">
                      {r.xp_amount.toLocaleString("id-ID")} XP ={" "}
                      {formatCurrency(Number(r.rupiah_amount), "IDR", locale)}
                    </p>
                    <p className="text-brand-muted">
                      {new Date(r.effective_from).toLocaleString(locale)}
                    </p>
                  </div>
                  <Badge variant={r.is_active ? "teal" : "outline"}>
                    {r.is_active ? t("rewards.admin.activeBadge") : "Arsip"}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-brand-navy" />
              {t("rewards.admin.globalSettingsTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveSettings} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="min-ex-xp">{t("rewards.admin.minExchangeXpLabel")}</Label>
                  <Input
                    id="min-ex-xp"
                    type="number"
                    min={1}
                    required
                    value={minExchangeXp}
                    onChange={(e) => setMinExchangeXp(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="min-wd">{t("rewards.admin.minWithdrawalLabel")}</Label>
                  <Input
                    id="min-wd"
                    type="number"
                    min={1000}
                    required
                    value={minWithdraw}
                    onChange={(e) => setMinWithdraw(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="max-day">{t("rewards.admin.maxDailyLabel")}</Label>
                  <Input
                    id="max-day"
                    type="number"
                    min={1000}
                    required
                    value={maxDaily}
                    onChange={(e) => setMaxDaily(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="max-month">{t("rewards.admin.maxMonthlyLabel")}</Label>
                  <Input
                    id="max-month"
                    type="number"
                    min={1000}
                    required
                    value={maxMonthly}
                    onChange={(e) => setMaxMonthly(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="adm-fee">{t("rewards.admin.adminFeeLabel")}</Label>
                  <Input
                    id="adm-fee"
                    type="number"
                    min={0}
                    required
                    value={adminFee}
                    onChange={(e) => setAdminFee(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="eta-days">{t("rewards.admin.estimatedDaysLabel")}</Label>
                  <Input
                    id="eta-days"
                    required
                    value={etaDays}
                    onChange={(e) => setEtaDays(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="payout-mode">{t("rewards.admin.payoutModeLabel")}</Label>
                <select
                  id="payout-mode"
                  value={payoutMode}
                  onChange={(e) =>
                    setPayoutMode(e.target.value as "manual" | "provider_sandbox" | "provider_live")
                  }
                  className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="manual">{t("rewards.admin.payoutModeManual")}</option>
                  <option value="provider_sandbox">{t("rewards.admin.payoutModeSandbox")}</option>
                  <option value="provider_live">{t("rewards.admin.payoutModeLive")}</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="settings-reason">{t("rewards.admin.reasonLabel")}</Label>
                <Input
                  id="settings-reason"
                  required
                  minLength={3}
                  value={settingsReason}
                  onChange={(e) => setSettingsReason(e.target.value)}
                  placeholder={t("rewards.admin.reasonPlaceholder")}
                />
              </div>

              <Button type="submit" disabled={updateSettingsMutation.isPending}>
                <Save className="h-4 w-4" />
                {t("rewards.admin.saveSettingsButton")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* 2. Configurable XP Rules per Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-brand-purple" />
            {t("rewards.admin.rulesSectionTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {configurableRules.map((rule) => {
            const draft = ruleDrafts[rule.id];
            if (!draft) return null;
            return (
              <div
                key={rule.id}
                className="rounded-xl border border-border bg-slate-50/50 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-brand-ink">
                      {isId ? rule.activity_name : rule.activity_name_en || rule.activity_name}
                    </p>
                    <p className="font-mono text-xs text-brand-muted">
                      {rule.activity_code} · {rule.category}
                    </p>
                  </div>
                  <Badge variant={draft.isActive ? "teal" : "outline"}>
                    {draft.isActive ? t("rewards.admin.activeBadge") : "Nonaktif"}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="space-y-1">
                    <Label className="text-xs">{t("rewards.admin.ruleXpLabel")}</Label>
                    <Input
                      type="number"
                      min={0}
                      value={draft.xpAmount}
                      onChange={(e) =>
                        setRuleDrafts((prev) => ({
                          ...prev,
                          [rule.id]: { ...prev[rule.id], xpAmount: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("rewards.admin.ruleMaxAwardsLabel")}</Label>
                    <Input
                      type="number"
                      min={1}
                      placeholder="∞"
                      value={draft.maxAwards}
                      onChange={(e) =>
                        setRuleDrafts((prev) => ({
                          ...prev,
                          [rule.id]: { ...prev[rule.id], maxAwards: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("rewards.admin.ruleFrequencyLabel")}</Label>
                    <select
                      value={draft.frequency}
                      onChange={(e) =>
                        setRuleDrafts((prev) => ({
                          ...prev,
                          [rule.id]: { ...prev[rule.id], frequency: e.target.value },
                        }))
                      }
                      className="flex h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
                    >
                      <option value="once">once</option>
                      <option value="per_entity">per_entity</option>
                      <option value="daily">daily</option>
                      <option value="weekly">weekly</option>
                      <option value="monthly">monthly</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">{t("rewards.admin.reasonLabel")}</Label>
                    <Input
                      value={draft.reason}
                      onChange={(e) =>
                        setRuleDrafts((prev) => ({
                          ...prev,
                          [rule.id]: { ...prev[rule.id], reason: e.target.value },
                        }))
                      }
                      placeholder={t("rewards.admin.reasonPlaceholder")}
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <label className="flex h-10 items-center gap-1.5 text-xs text-brand-ink">
                      <input
                        type="checkbox"
                        checked={draft.isActive}
                        onChange={(e) =>
                          setRuleDrafts((prev) => ({
                            ...prev,
                            [rule.id]: { ...prev[rule.id], isActive: e.target.checked },
                          }))
                        }
                      />
                      {t("rewards.admin.ruleActiveLabel")}
                    </label>
                    <Button
                      size="sm"
                      disabled={updateRuleMutation.isPending}
                      onClick={() => void handleSaveRule(rule)}
                    >
                      <Save className="h-3.5 w-3.5" />
                      {t("rewards.admin.saveRuleButton")}
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
