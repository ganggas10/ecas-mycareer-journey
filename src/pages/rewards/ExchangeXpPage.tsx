import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ArrowRightLeft, CheckCircle2, Info, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useExchangeXp, useRewardsOverview } from "@/hooks/useRewards";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ExchangeXpPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useRewardsOverview(userId ?? undefined);
  const exchangeMutation = useExchangeXp(userId ?? undefined);

  const [xpInput, setXpInput] = useState("5000");
  const [confirmOpen, setConfirmOpen] = useState(false);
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
  const rate = data.activeRate;
  const minXp = data.settings.min_exchange_xp;
  const parsedXp = Math.max(0, Math.floor(Number(xpInput) || 0));

  const estimatedRupiah =
    rate && parsedXp > 0
      ? Math.round((parsedXp / rate.xp_amount) * Number(rate.rupiah_amount) * 100) / 100
      : 0;
  const previousBalance = data.wallet.available_balance;
  const projectedBalance = previousBalance + estimatedRupiah;

  const isBelowMin = parsedXp < minXp;
  const isInsufficient = parsedXp > data.xpBalance.available_xp;
  const canExchange =
    Boolean(rate) && !data.xpBalance.is_frozen && !isBelowMin && !isInsufficient && estimatedRupiah > 0;

  const handleConfirmExchange = async () => {
    setBanner(null);
    try {
      const res = await exchangeMutation.mutateAsync(parsedXp);
      setConfirmOpen(false);
      setBanner({
        type: "success",
        text: t("rewards.exchange.successMessage", {
          xp: res.xp_spent.toLocaleString("id-ID"),
          rupiah: formatCurrency(Number(res.rupiah_amount), "IDR", locale),
        }),
      });
    } catch (err) {
      setConfirmOpen(false);
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("rewards.exchange.eyebrow")}
        title={t("rewards.exchange.title")}
        description={t("rewards.exchange.subtitle")}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard/rewards">
              <ArrowLeft className="h-4 w-4" />
              {t("nav.myRewards")}
            </Link>
          </Button>
        }
      />

      <div className="container max-w-4xl space-y-6 py-8">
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

        {/* Active Exchange Rate Banner */}
        <Card className="border-brand-teal/30 bg-teal-50/40">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-brand-teal">
                {t("rewards.exchange.currentRateLabel")}
              </p>
              <p className="mt-1 text-xl font-extrabold text-brand-navy">
                {rate
                  ? `${rate.xp_amount.toLocaleString("id-ID")} XP = ${formatCurrency(Number(rate.rupiah_amount), "IDR", locale)}`
                  : "—"}
              </p>
              {rate && (
                <p className="mt-0.5 text-xs text-brand-muted">
                  {t("rewards.exchange.effectiveSince", {
                    date: new Date(rate.effective_from).toLocaleDateString(locale),
                  })}
                </p>
              )}
            </div>
            <Badge variant="navy">
              {t("rewards.exchange.minExchangeLabel", { min: minXp.toLocaleString("id-ID") })}
            </Badge>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Input Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("rewards.exchange.xpInputLabel")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="xpAmount">{t("rewards.exchange.xpInputLabel")}</Label>
                <Input
                  id="xpAmount"
                  type="number"
                  min={minXp}
                  step={500}
                  value={xpInput}
                  onChange={(e) => setXpInput(e.target.value)}
                />
                {isBelowMin && (
                  <p className="text-xs text-amber-700">
                    {t("rewards.exchange.belowMinimum", { min: minXp.toLocaleString("id-ID") })}
                  </p>
                )}
                {isInsufficient && (
                  <p className="text-xs text-red-600">{t("rewards.exchange.insufficientXp")}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {[minXp, minXp * 2, data.xpBalance.available_xp]
                  .filter((v, idx, arr) => v > 0 && arr.indexOf(v) === idx)
                  .map((preset) => (
                    <Button
                      key={preset}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setXpInput(String(preset))}
                    >
                      {preset.toLocaleString("id-ID")} XP
                    </Button>
                  ))}
              </div>

              <Button
                type="button"
                variant="teal"
                className="w-full"
                disabled={!canExchange || exchangeMutation.isPending}
                onClick={() => setConfirmOpen(true)}
              >
                {exchangeMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRightLeft className="h-4 w-4" />
                )}
                {t("rewards.exchange.confirmButton")}
              </Button>
            </CardContent>
          </Card>

          {/* Transparent Breakdown Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("rewards.exchange.summaryTitle")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-brand-muted">{t("rewards.exchange.availableXpRow")}</span>
                <span className="font-bold text-brand-ink">
                  {data.xpBalance.available_xp.toLocaleString("id-ID")} XP
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-brand-muted">{t("rewards.exchange.exchangeAmountRow")}</span>
                <span className="font-bold text-brand-purple">
                  -{parsedXp.toLocaleString("id-ID")} XP
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2.5">
                <span className="text-brand-muted">{t("rewards.exchange.estimatedRupiahRow")}</span>
                <span className="text-base font-extrabold text-brand-teal">
                  +{formatCurrency(estimatedRupiah, "IDR", locale)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-brand-muted">{t("rewards.exchange.previousBalanceRow")}</span>
                <span className="font-semibold text-brand-ink">
                  {formatCurrency(previousBalance, "IDR", locale)}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-brand-surface p-3 font-bold text-brand-navy">
                <span>{t("rewards.exchange.projectedBalanceRow")}</span>
                <span>{formatCurrency(projectedBalance, "IDR", locale)}</span>
              </div>
              <p className="flex items-start gap-1.5 pt-1 text-[11px] text-brand-muted">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{t("rewards.disclaimer")}</span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t("rewards.exchange.confirmModalTitle")}
        description={t("rewards.exchange.confirmModalDesc", {
          xp: parsedXp.toLocaleString("id-ID"),
          rupiah: formatCurrency(estimatedRupiah, "IDR", locale),
        })}
        loading={exchangeMutation.isPending}
        onConfirm={() => void handleConfirmExchange()}
      />
    </div>
  );
}
