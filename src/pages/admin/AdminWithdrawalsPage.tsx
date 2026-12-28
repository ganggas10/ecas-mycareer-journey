import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Webhook,
  XCircle,
} from "lucide-react";
import { useAdminWithdrawals, useProcessWithdrawal } from "@/hooks/useAdminRewards";
import type { AdminWithdrawalItem } from "@/services/admin-reward.service";
import { formatCurrency } from "@/lib/utils";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const STATUS_FILTERS = [
  "all",
  "requested",
  "under_review",
  "approved",
  "processing",
  "paid",
  "rejected",
  "cancelled",
] as const;

export default function AdminWithdrawalsPage() {
  const { t, i18n } = useTranslation();
  const { data, isLoading, error, refetch } = useAdminWithdrawals();
  const processMutation = useProcessWithdrawal();

  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("all");
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [paidTarget, setPaidTarget] = useState<AdminWithdrawalItem | null>(null);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [paidNote, setPaidNote] = useState("");

  const [rejectTarget, setRejectTarget] = useState<AdminWithdrawalItem | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const filteredWithdrawals = useMemo(() => {
    const rows = data?.withdrawals ?? [];
    if (statusFilter === "all") return rows;
    return rows.filter((w) => w.status === statusFilter);
  }, [data?.withdrawals, statusFilter]);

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

  const handleQuickTransition = async (
    item: AdminWithdrawalItem,
    nextStatus: "under_review" | "approved" | "processing",
  ) => {
    setBanner(null);
    try {
      await processMutation.mutateAsync({
        withdrawalId: item.id,
        newStatus: nextStatus,
        reason: `Status updated to ${nextStatus} by admin`,
      });
      setBanner({ type: "success", text: t("rewards.admin.withdrawalProcessed") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleConfirmPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paidTarget) return;
    setBanner(null);
    try {
      await processMutation.mutateAsync({
        withdrawalId: paidTarget.id,
        newStatus: "paid",
        referenceNumber,
        reason: paidNote || `Manual payout paid (Ref: ${referenceNumber})`,
      });
      setPaidTarget(null);
      setReferenceNumber("");
      setPaidNote("");
      setBanner({ type: "success", text: t("rewards.admin.withdrawalProcessed") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBanner(null);
    try {
      await processMutation.mutateAsync({
        withdrawalId: rejectTarget.id,
        newStatus: "rejected",
        reason: rejectReason,
      });
      setRejectTarget(null);
      setRejectReason("");
      setBanner({ type: "success", text: t("rewards.admin.withdrawalProcessed") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const statusBadgeVariant = (status: string) => {
    if (status === "paid") return "teal" as const;
    if (status === "rejected" || status === "cancelled") return "destructive" as const;
    if (status === "approved" || status === "processing") return "purple" as const;
    return "outline" as const;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("rewards.admin.eyebrow")}
        title={t("rewards.admin.withdrawalsTitle")}
        description={t("rewards.admin.withdrawalsSubtitle")}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/rewards">
              <ArrowLeft className="h-4 w-4" />
              {t("nav.adminRewards")}
            </Link>
          </Button>
        }
      />

      {/* Honest Manual Payout Safety Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-sm text-amber-900">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">{t("rewards.admin.manualPayoutNoticeTitle")}</p>
          <p className="mt-0.5 text-xs text-amber-800">{t("rewards.admin.manualPayoutNoticeDesc")}</p>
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

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((st) => (
          <Button
            key={st}
            size="sm"
            variant={statusFilter === st ? "default" : "outline"}
            onClick={() => setStatusFilter(st)}
          >
            {st === "all"
              ? t("rewards.admin.filterAll")
              : t(`rewards.withdraw.statuses.${st}`)}
          </Button>
        ))}
      </div>

      {/* Withdrawal Queue */}
      <Card>
        <CardContent className="pt-6">
          {filteredWithdrawals.length === 0 ? (
            <p className="py-6 text-center text-sm text-brand-muted">
              {t("rewards.admin.noWithdrawals")}
            </p>
          ) : (
            <div className="space-y-4">
              {filteredWithdrawals.map((item) => {
                const isFinal = ["paid", "rejected", "cancelled"].includes(item.status);
                const isRevealed = Boolean(revealedIds[item.id]);
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-white p-4 shadow-sm"
                  >
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-brand-ink">{item.user_name}</span>
                          <Badge variant={statusBadgeVariant(item.status)}>
                            {t(`rewards.withdraw.statuses.${item.status}`)}
                          </Badge>
                          {item.is_user_frozen && (
                            <Badge variant="destructive">{t("rewards.admin.frozenBadge")}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-brand-ink">
                          <strong>{formatCurrency(item.net_amount, "IDR", locale)}</strong>{" "}
                          <span className="text-xs text-brand-muted">
                            (Gross {formatCurrency(item.amount, "IDR", locale)} − Fee{" "}
                            {formatCurrency(item.admin_fee, "IDR", locale)})
                          </span>
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-brand-muted">
                          <span className="font-medium uppercase text-brand-navy">
                            {item.provider ?? "—"}
                            {item.bank_code ? ` (${item.bank_code})` : ""}
                          </span>
                          <span>·</span>
                          <span>{item.account_name ?? "—"}</span>
                          <span>·</span>
                          <span className="font-mono text-brand-ink">
                            {isRevealed
                              ? item.account_number_decoded ?? "—"
                              : item.account_number_masked ?? "—"}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-xs"
                            onClick={() =>
                              setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                          >
                            {isRevealed ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                {t("rewards.admin.hideAccount")}
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" />
                                {t("rewards.admin.revealAccount")}
                              </>
                            )}
                          </Button>
                        </div>
                        <p className="text-[11px] text-brand-muted">
                          ID: {item.id.slice(0, 8)} ·{" "}
                          {new Date(item.requested_at).toLocaleString(locale)}
                        </p>
                        {item.reference_number && (
                          <p className="text-xs font-medium text-brand-teal">
                            {t("rewards.withdraw.referenceLabel", { ref: item.reference_number })}
                          </p>
                        )}
                        {item.rejection_reason && (
                          <p className="text-xs text-red-600">
                            {t("rewards.withdraw.rejectionLabel", { reason: item.rejection_reason })}
                          </p>
                        )}
                      </div>

                      {!isFinal && (
                        <div className="flex flex-wrap gap-2">
                          {item.status === "requested" && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={processMutation.isPending}
                              onClick={() => void handleQuickTransition(item, "under_review")}
                            >
                              {t("rewards.admin.markUnderReview")}
                            </Button>
                          )}
                          {(item.status === "requested" || item.status === "under_review") && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={processMutation.isPending}
                              onClick={() => void handleQuickTransition(item, "approved")}
                            >
                              {t("rewards.admin.markApproved")}
                            </Button>
                          )}
                          {item.status === "approved" && (
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={processMutation.isPending}
                              onClick={() => void handleQuickTransition(item, "processing")}
                            >
                              {t("rewards.admin.markProcessing")}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            disabled={processMutation.isPending}
                            onClick={() => {
                              setPaidTarget(item);
                              setReferenceNumber("");
                              setPaidNote("");
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {t("rewards.admin.markPaid")}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={processMutation.isPending}
                            onClick={() => {
                              setRejectTarget(item);
                              setRejectReason("");
                            }}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            {t("rewards.admin.markRejected")}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Webhook Reconciliation Events */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Webhook className="h-4 w-4 text-brand-purple" />
            {t("rewards.admin.webhooksTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.webhookEvents.length === 0 ? (
            <p className="text-sm text-brand-muted">{t("rewards.admin.noWebhooks")}</p>
          ) : (
            <div className="space-y-2">
              {data.webhookEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{ev.provider}</Badge>
                    <span className="font-mono">{ev.external_event_id}</span>
                    <Badge variant="teal">{ev.event_status}</Badge>
                  </div>
                  <span className="text-brand-muted">
                    {new Date(ev.processed_at).toLocaleString(locale)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mark Paid Modal (Mandatory Reference Number) */}
      <Dialog open={Boolean(paidTarget)} onOpenChange={(open) => !open && setPaidTarget(null)}>
        <DialogContent>
          <DialogTitle>{t("rewards.admin.markPaid")}</DialogTitle>
          <DialogDescription>
            {paidTarget &&
              `${paidTarget.user_name} · ${formatCurrency(paidTarget.net_amount, "IDR", locale)} (${paidTarget.provider?.toUpperCase()} ${paidTarget.account_number_masked})`}
          </DialogDescription>
          <form onSubmit={handleConfirmPaid} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ref-num">{t("rewards.admin.referenceNumberLabel")}</Label>
              <Input
                id="ref-num"
                required
                minLength={3}
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder={t("rewards.admin.referenceNumberPlaceholder")}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paid-note">{t("rewards.admin.reasonLabel")}</Label>
              <Input
                id="paid-note"
                value={paidNote}
                onChange={(e) => setPaidNote(e.target.value)}
                placeholder={t("rewards.admin.reasonPlaceholder")}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setPaidTarget(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" disabled={processMutation.isPending}>
                {t("actions.confirm")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reject & Refund Modal (Mandatory Reason -> Atomic Reversal) */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogTitle>{t("rewards.admin.markRejected")}</DialogTitle>
          <DialogDescription>
            {rejectTarget &&
              `${rejectTarget.user_name} · ${formatCurrency(rejectTarget.amount, "IDR", locale)}`}
          </DialogDescription>
          <form onSubmit={handleConfirmReject} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reject-reason">{t("rewards.admin.reasonLabel")}</Label>
              <Input
                id="reject-reason"
                required
                minLength={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={t("rewards.admin.reasonPlaceholder")}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setRejectTarget(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="destructive" disabled={processMutation.isPending}>
                {t("actions.confirm")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
