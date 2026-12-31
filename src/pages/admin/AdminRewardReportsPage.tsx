import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRightLeft,
  Coins,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { useAdminRewardReports } from "@/hooks/useAdminRewards";
import { buildCsvContent, triggerCsvDownload } from "@/services/admin-reward.service";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AdminRewardReportsPage() {
  const { t, i18n } = useTranslation();
  const { data, isLoading, error, refetch } = useAdminRewardReports();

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
  const dateStamp = new Date().toISOString().slice(0, 10);

  const exportXpCsv = () => {
    const csv = buildCsvContent(
      ["id", "created_at", "user_name", "activity_code", "transaction_type", "xp_amount", "status", "description"],
      data.xpTransactions.map((tx) => [
        tx.id,
        tx.created_at,
        tx.user_name,
        tx.activity_code,
        tx.transaction_type,
        tx.xp_amount,
        tx.status,
        tx.description,
      ]),
    );
    triggerCsvDownload(`mycareer-xp-ledger-${dateStamp}.csv`, csv);
  };

  const exportRewardCsv = () => {
    const csv = buildCsvContent(
      [
        "id",
        "created_at",
        "user_name",
        "transaction_type",
        "amount_idr",
        "xp_spent",
        "rate_xp_snapshot",
        "rate_rupiah_snapshot",
        "status",
        "description",
      ],
      data.rewardTransactions.map((tx) => [
        tx.id,
        tx.created_at,
        tx.user_name,
        tx.transaction_type,
        tx.amount,
        tx.xp_spent ?? "",
        tx.rate_xp_snapshot ?? "",
        tx.rate_rupiah_snapshot ?? "",
        tx.status,
        tx.description,
      ]),
    );
    triggerCsvDownload(`mycareer-reward-ledger-${dateStamp}.csv`, csv);
  };

  const exportWithdrawalsCsv = () => {
    const csv = buildCsvContent(
      [
        "id",
        "requested_at",
        "user_name",
        "provider",
        "bank_code",
        "account_name",
        "account_number_masked",
        "gross_amount_idr",
        "admin_fee_idr",
        "net_amount_idr",
        "status",
        "reference_number",
        "rejection_reason",
        "paid_at",
      ],
      data.withdrawals.map((w) => [
        w.id,
        w.requested_at,
        w.user_name,
        w.provider ?? "",
        w.bank_code ?? "",
        w.account_name ?? "",
        w.account_number_masked ?? "",
        w.amount,
        w.admin_fee,
        w.net_amount,
        w.status,
        w.reference_number ?? "",
        w.rejection_reason ?? "",
        w.paid_at ?? "",
      ]),
    );
    triggerCsvDownload(`mycareer-withdrawals-${dateStamp}.csv`, csv);
  };

  const exportAuditCsv = () => {
    const csv = buildCsvContent(
      ["id", "created_at", "admin_name", "action", "entity_type", "entity_id", "reason", "old_value", "new_value"],
      data.logs.map((log) => [
        log.id,
        log.created_at,
        log.admin_name,
        log.action,
        log.entity_type,
        log.entity_id ?? "",
        log.reason,
        JSON.stringify(log.old_value),
        JSON.stringify(log.new_value),
      ]),
    );
    triggerCsvDownload(`mycareer-reward-audit-logs-${dateStamp}.csv`, csv);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("rewards.admin.eyebrow")}
        title={t("rewards.admin.reportsTitle")}
        description={t("rewards.admin.reportsSubtitle")}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/rewards">
              <ArrowLeft className="h-4 w-4" />
              {t("nav.adminRewards")}
            </Link>
          </Button>
        }
      />

      {/* Financial Reconciliation Summary */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("rewards.admin.reportStats.xpTxCount")}
          value={data.summary.totalXpTxCount}
          icon={<Coins className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.reportStats.exchangeRupiah")}
          value={formatCurrency(data.summary.totalExchangeRupiah, "IDR", locale)}
          icon={<ArrowRightLeft className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.reportStats.paidNet")}
          value={formatCurrency(data.summary.totalPaidWithdrawalsNet, "IDR", locale)}
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatCard
          label={t("rewards.admin.reportStats.adminFees")}
          value={formatCurrency(data.summary.totalAdminFeesCollected, "IDR", locale)}
          icon={<FileSpreadsheet className="h-5 w-5" />}
        />
      </div>

      {/* Real CSV Export Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5 text-brand-teal" />
            {t("rewards.admin.exportSectionTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={exportXpCsv}>
            <Download className="h-4 w-4" />
            {t("rewards.admin.exportXpCsv")} ({data.xpTransactions.length})
          </Button>
          <Button variant="outline" onClick={exportRewardCsv}>
            <Download className="h-4 w-4" />
            {t("rewards.admin.exportRewardCsv")} ({data.rewardTransactions.length})
          </Button>
          <Button variant="outline" onClick={exportWithdrawalsCsv}>
            <Download className="h-4 w-4" />
            {t("rewards.admin.exportWithdrawalsCsv")} ({data.withdrawals.length})
          </Button>
          <Button variant="outline" onClick={exportAuditCsv}>
            <Download className="h-4 w-4" />
            {t("rewards.admin.exportAuditCsv")} ({data.logs.length})
          </Button>
        </CardContent>
      </Card>

      {/* Admin Audit Log Trail */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand-purple" />
            {t("rewards.admin.auditLogsTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.logs.length === 0 ? (
            <p className="text-sm text-brand-muted">{t("rewards.admin.noAuditLogs")}</p>
          ) : (
            <div className="space-y-3">
              {data.logs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-border bg-slate-50/70 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="purple">{log.action}</Badge>
                      <span className="font-semibold text-brand-ink">{log.admin_name}</span>
                      <span className="font-mono text-brand-muted">
                        {log.entity_type}
                        {log.entity_id ? ` #${log.entity_id.slice(0, 8)}` : ""}
                      </span>
                    </div>
                    <span className="text-brand-muted">
                      {new Date(log.created_at).toLocaleString(locale)}
                    </span>
                  </div>
                  <p className="mt-2 text-brand-ink">{log.reason}</p>
                  <div className="mt-2 grid min-w-0 gap-2 sm:grid-cols-2">
                    <pre className="max-w-full overflow-x-auto break-all rounded-lg bg-white p-2 text-[11px] text-brand-muted">
                      old: {JSON.stringify(log.old_value)}
                    </pre>
                    <pre className="max-w-full overflow-x-auto break-all rounded-lg bg-white p-2 text-[11px] text-brand-ink">
                      new: {JSON.stringify(log.new_value)}
                    </pre>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
