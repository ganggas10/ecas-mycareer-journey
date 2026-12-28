import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useRewardsOverview } from "@/hooks/useRewards";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function RewardTransactionsPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useRewardsOverview(userId ?? undefined);
  const [tab, setTab] = useState<"xp" | "wallet" | "withdrawals">("xp");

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

  return (
    <div>
      <PageHeader
        eyebrow={t("rewards.transactions.eyebrow")}
        title={t("rewards.transactions.title")}
        description={t("rewards.transactions.subtitle")}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard/rewards">
              <ArrowLeft className="h-4 w-4" />
              {t("nav.myRewards")}
            </Link>
          </Button>
        }
      />

      <div className="container space-y-5 py-8">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={tab === "xp" ? "default" : "outline"}
            onClick={() => setTab("xp")}
          >
            {t("rewards.transactions.tabXp")} ({data.xpTransactions.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === "wallet" ? "default" : "outline"}
            onClick={() => setTab("wallet")}
          >
            {t("rewards.transactions.tabWallet")} ({data.rewardTransactions.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === "withdrawals" ? "default" : "outline"}
            onClick={() => setTab("withdrawals")}
          >
            {t("rewards.transactions.tabWithdrawals")} ({data.withdrawals.length})
          </Button>
        </div>

        <Card>
          <CardContent className="p-5">
            {tab === "xp" &&
              (data.xpTransactions.length === 0 ? (
                <p className="text-sm text-brand-muted">{t("rewards.dashboard.noXpHistory")}</p>
              ) : (
                <div className="space-y-2.5">
                  {data.xpTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-brand-surface/70 px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-brand-ink">{tx.description}</p>
                        <p className="text-brand-muted">
                          {tx.activity_code} · {new Date(tx.created_at).toLocaleString(locale)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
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
                    </div>
                  ))}
                </div>
              ))}

            {tab === "wallet" &&
              (data.rewardTransactions.length === 0 ? (
                <p className="text-sm text-brand-muted">
                  {t("rewards.dashboard.noExchangeHistory")}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {data.rewardTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-brand-surface/70 px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-brand-ink">{tx.description}</p>
                        <p className="text-brand-muted">
                          {tx.transaction_type} · {new Date(tx.created_at).toLocaleString(locale)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={
                            Number(tx.amount) > 0
                              ? "font-bold text-brand-teal"
                              : "font-bold text-brand-navy"
                          }
                        >
                          {Number(tx.amount) > 0 ? "+" : ""}
                          {formatCurrency(Number(tx.amount), "IDR", locale)}
                        </span>
                        <Badge variant="outline">
                          {t(`rewards.transactions.txStatuses.${tx.status}`, {
                            defaultValue: tx.status,
                          })}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ))}

            {tab === "withdrawals" &&
              (data.withdrawals.length === 0 ? (
                <p className="text-sm text-brand-muted">{t("rewards.withdraw.noWithdrawals")}</p>
              ) : (
                <div className="space-y-2.5">
                  {data.withdrawals.map((w) => (
                    <div
                      key={w.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-brand-surface/70 px-4 py-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-brand-ink">
                          {formatCurrency(Number(w.amount), "IDR", locale)} (Net:{" "}
                          {formatCurrency(Number(w.net_amount), "IDR", locale)})
                        </p>
                        <p className="text-brand-muted">
                          {new Date(w.requested_at).toLocaleString(locale)}
                          {w.reference_number ? ` · Ref: ${w.reference_number}` : ""}
                        </p>
                      </div>
                      <Badge variant={w.status === "paid" ? "teal" : "warning"}>
                        {t(`rewards.withdraw.statuses.${w.status}`, { defaultValue: w.status })}
                      </Badge>
                    </div>
                  ))}
                </div>
              ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
