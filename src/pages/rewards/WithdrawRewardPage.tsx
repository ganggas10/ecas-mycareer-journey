import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Info,
  Loader2,
  Plus,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useDeactivatePayoutMethod,
  useRequestWithdrawal,
  useRewardsOverview,
  useSavePayoutMethod,
} from "@/hooks/useRewards";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

function getWithdrawalBadgeVariant(status: string): BadgeProps["variant"] {
  switch (status) {
    case "paid":
      return "teal";
    case "approved":
    case "processing":
      return "default";
    case "under_review":
    case "requested":
      return "warning";
    default:
      return "destructive";
  }
}

export default function WithdrawRewardPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useRewardsOverview(userId ?? undefined);
  const saveMethodMutation = useSavePayoutMethod(userId ?? undefined);
  const deactivateMutation = useDeactivatePayoutMethod(userId ?? undefined);
  const withdrawMutation = useRequestWithdrawal(userId ?? undefined);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [methodType, setMethodType] = useState<"ewallet" | "bank">("ewallet");
  const [provider, setProvider] = useState<"gopay" | "dana" | "ovo" | "shopeepay" | "bank_transfer">("gopay");
  const [bankCode, setBankCode] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");

  const [selectedMethodId, setSelectedMethodId] = useState("");
  const [amountInput, setAmountInput] = useState("25000");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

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

  const locale = i18n.language === "id" ? "id-ID" : "en-US";
  const settings = data.settings;
  const activeMethodId = selectedMethodId || data.payoutMethods[0]?.id || "";
  const parsedAmount = Math.max(0, Number(amountInput) || 0);
  const adminFee = Number(settings.admin_fee);
  const netAmount = Math.max(0, parsedAmount - adminFee);
  const minWithdraw = Number(settings.min_withdrawal_amount);

  const canSubmitWithdraw =
    Boolean(activeMethodId) &&
    !data.xpBalance.is_frozen &&
    parsedAmount >= minWithdraw &&
    parsedAmount <= data.wallet.available_balance &&
    netAmount > 0;

  const handleSaveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const saved = await saveMethodMutation.mutateAsync({
        methodType,
        provider: methodType === "bank" ? "bank_transfer" : provider,
        accountName,
        accountNumber,
        bankCode: methodType === "bank" ? bankCode : null,
      });
      setSelectedMethodId(saved.id);
      setAddModalOpen(false);
      setAccountName("");
      setAccountNumber("");
      setBankCode("");
      setBanner({ type: "success", text: t("rewards.withdraw.methodSaved") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleSubmitWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitWithdraw) return;
    setBanner(null);
    try {
      await withdrawMutation.mutateAsync({
        payoutMethodId: activeMethodId,
        amount: parsedAmount,
      });
      setBanner({ type: "success", text: t("rewards.withdraw.withdrawSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("rewards.withdraw.eyebrow")}
        title={t("rewards.withdraw.title")}
        description={t("rewards.withdraw.subtitle")}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard/rewards">
              <ArrowLeft className="h-4 w-4" />
              {t("nav.myRewards")}
            </Link>
          </Button>
        }
      />

      <div className="container space-y-6 py-8">
        {/* Transparent Manual Payout Mode Notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-sm text-brand-navy">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div>
            <p className="font-semibold">{t("rewards.withdraw.manualModeBannerTitle")}</p>
            <p className="mt-0.5 text-xs text-brand-muted">
              {t("rewards.withdraw.manualModeBannerDesc")}
            </p>
          </div>
        </div>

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

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Saved Payout Methods */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">{t("rewards.withdraw.methodsTitle")}</CardTitle>
              <Button type="button" size="sm" onClick={() => setAddModalOpen(true)}>
                <Plus className="h-4 w-4" />
                {t("rewards.withdraw.addMethodButton")}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.payoutMethods.length === 0 ? (
                <p className="text-sm text-brand-muted">{t("rewards.withdraw.noMethods")}</p>
              ) : (
                data.payoutMethods.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-brand-surface/70 p-3.5 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-navy/10 text-brand-navy">
                        {m.method_type === "bank" ? (
                          <Building2 className="h-4 w-4" />
                        ) : (
                          <Smartphone className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-brand-ink">
                          {m.method_type === "bank" ? m.bank_code : m.provider.toUpperCase()} ·{" "}
                          <span className="font-mono">{m.account_number_masked}</span>
                        </p>
                        <p className="text-brand-muted">{m.account_name}</p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={deactivateMutation.isPending}
                      onClick={() => void deactivateMutation.mutateAsync(m.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Withdrawal Request Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between text-base">
                <span>{t("rewards.withdraw.formTitle")}</span>
                <Badge variant="teal">
                  {formatCurrency(data.wallet.available_balance, "IDR", locale)}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitWithdraw} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="payoutMethod">{t("rewards.withdraw.selectMethodLabel")}</Label>
                  <select
                    id="payoutMethod"
                    value={activeMethodId}
                    onChange={(e) => setSelectedMethodId(e.target.value)}
                    className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-brand-ink"
                  >
                    {data.payoutMethods.length === 0 ? (
                      <option value="">{t("rewards.withdraw.noMethods")}</option>
                    ) : (
                      data.payoutMethods.map((m) => (
                        <option key={m.id} value={m.id}>
                          {(m.method_type === "bank" ? m.bank_code : m.provider.toUpperCase()) ?? ""}{" "}
                          — {m.account_number_masked} ({m.account_name})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="withdrawAmount">{t("rewards.withdraw.amountLabel")}</Label>
                  <Input
                    id="withdrawAmount"
                    type="number"
                    min={minWithdraw}
                    step={5000}
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                  />
                  <p className="text-[11px] text-brand-muted">
                    {t("rewards.withdraw.minWithdrawNote", {
                      min: formatCurrency(minWithdraw, "IDR", locale),
                      fee: formatCurrency(adminFee, "IDR", locale),
                      eta: settings.estimated_payout_days,
                    })}
                  </p>
                  <p className="text-[11px] text-brand-muted">
                    {t("rewards.withdraw.limitsNote", {
                      daily: formatCurrency(Number(settings.max_daily_withdrawal), "IDR", locale),
                      monthly: formatCurrency(Number(settings.max_monthly_withdrawal), "IDR", locale),
                    })}
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border border-border bg-brand-surface p-3.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-brand-muted">{t("rewards.withdraw.grossAmountRow")}</span>
                    <span className="font-semibold text-brand-ink">
                      {formatCurrency(parsedAmount, "IDR", locale)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-brand-muted">{t("rewards.withdraw.adminFeeRow")}</span>
                    <span className="font-semibold text-brand-ink">
                      -{formatCurrency(adminFee, "IDR", locale)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 text-sm font-extrabold text-brand-navy">
                    <span>{t("rewards.withdraw.netAmountRow")}</span>
                    <span className="text-brand-teal">
                      {formatCurrency(netAmount, "IDR", locale)}
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  variant="navy"
                  className="w-full"
                  disabled={!canSubmitWithdraw || withdrawMutation.isPending}
                >
                  {withdrawMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wallet className="h-4 w-4" />
                  )}
                  {t("rewards.withdraw.submitWithdrawButton")}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Withdrawal History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("rewards.withdraw.historyTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            {data.withdrawals.length === 0 ? (
              <p className="text-sm text-brand-muted">{t("rewards.withdraw.noWithdrawals")}</p>
            ) : (
              <div className="space-y-3">
                {data.withdrawals.map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-brand-surface/70 p-4 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-brand-ink">
                        {formatCurrency(Number(w.amount), "IDR", locale)}{" "}
                        <span className="text-xs font-normal text-brand-muted">
                          (Net: {formatCurrency(Number(w.net_amount), "IDR", locale)})
                        </span>
                      </p>
                      <p className="text-brand-muted">
                        {new Date(w.requested_at).toLocaleString(locale)}
                      </p>
                      {w.reference_number && (
                        <p className="font-mono text-brand-teal">
                          {t("rewards.withdraw.referenceLabel", { ref: w.reference_number })}
                        </p>
                      )}
                      {w.rejection_reason && (
                        <p className="text-red-600">
                          {t("rewards.withdraw.rejectionLabel", { reason: w.rejection_reason })}
                        </p>
                      )}
                    </div>
                    <Badge variant={getWithdrawalBadgeVariant(w.status)}>
                      {t(`rewards.withdraw.statuses.${w.status}`, { defaultValue: w.status })}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Payout Method Dialog */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle className="text-lg font-bold text-brand-navy">
            {t("rewards.withdraw.addMethodButton")}
          </DialogTitle>
          <DialogDescription className="text-xs text-brand-muted">
            {t("rewards.withdraw.accountNumberHint")}
          </DialogDescription>
          <form onSubmit={handleSaveMethod} className="mt-4 space-y-3.5">
            <div className="space-y-1">
              <Label>{t("rewards.withdraw.methodTypeLabel")}</Label>
              <select
                value={methodType}
                onChange={(e) => {
                  const val = e.target.value as "ewallet" | "bank";
                  setMethodType(val);
                  setProvider(val === "bank" ? "bank_transfer" : "gopay");
                }}
                className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
              >
                <option value="ewallet">{t("rewards.withdraw.ewalletOption")}</option>
                <option value="bank">{t("rewards.withdraw.bankOption")}</option>
              </select>
            </div>

            {methodType === "ewallet" ? (
              <div className="space-y-1">
                <Label>{t("rewards.withdraw.providerLabel")}</Label>
                <select
                  value={provider}
                  onChange={(e) =>
                    setProvider(e.target.value as "gopay" | "dana" | "ovo" | "shopeepay")
                  }
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
                >
                  <option value="gopay">GoPay</option>
                  <option value="dana">DANA</option>
                  <option value="ovo">OVO</option>
                  <option value="shopeepay">ShopeePay</option>
                </select>
              </div>
            ) : (
              <div className="space-y-1">
                <Label>{t("rewards.withdraw.bankNameLabel")}</Label>
                <Input
                  required
                  placeholder="BCA / BRI / BNI / Mandiri / BSI"
                  value={bankCode}
                  onChange={(e) => setBankCode(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1">
              <Label>{t("rewards.withdraw.accountNameLabel")}</Label>
              <Input
                required
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <Label>{t("rewards.withdraw.accountNumberLabel")}</Label>
              <Input
                required
                inputMode="numeric"
                placeholder="08xxxxxxxxxx / 1234567890"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setAddModalOpen(false)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" disabled={saveMethodMutation.isPending}>
                {t("rewards.withdraw.saveMethodButton")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
