import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Edit3,
  ExternalLink,
  Loader2,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import {
  useAddSettingsPayoutMethod,
  useDeactivateSettingsPayoutMethod,
  useSetPrimaryPayoutMethod,
  useSettingsPayoutMethods,
  useUpdateSettingsPayoutMethod,
} from "@/hooks/useSettings";
import type { PayoutMethodRow } from "@/services/settings.service";

export function PaymentSettingsSection() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { data: methods = [], isLoading } = useSettingsPayoutMethods(userId ?? undefined);
  const addMutation = useAddSettingsPayoutMethod(userId ?? undefined);
  const updateMutation = useUpdateSettingsPayoutMethod(userId ?? undefined);
  const primaryMutation = useSetPrimaryPayoutMethod(userId ?? undefined);
  const deleteMutation = useDeactivateSettingsPayoutMethod(userId ?? undefined);

  const [showAddForm, setShowAddForm] = useState(false);
  const [methodType, setMethodType] = useState<"ewallet" | "bank">("ewallet");
  const [provider, setProvider] = useState<"gopay" | "dana" | "ovo" | "shopeepay" | "bank_transfer">(
    "gopay",
  );
  const [bankCode, setBankCode] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");

  const [editTarget, setEditTarget] = useState<PayoutMethodRow | null>(null);
  const [editName, setEditName] = useState("");
  const [editBank, setEditBank] = useState("");
  const [editNumber, setEditNumber] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<PayoutMethodRow | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleAddMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await addMutation.mutateAsync({
        methodType,
        provider: methodType === "bank" ? "bank_transfer" : provider,
        accountName,
        accountNumber,
        bankCode: methodType === "bank" ? bankCode : undefined,
      });
      setAccountName("");
      setAccountNumber("");
      setBankCode("");
      setShowAddForm(false);
      setBanner({ type: "success", text: t("rewards.withdraw.methodSaved") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleEditSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setBanner(null);
    try {
      await updateMutation.mutateAsync({
        methodId: editTarget.id,
        accountName: editName,
        accountNumber: editNumber.trim() || undefined,
        bankCode: editTarget.method_type === "bank" ? editBank : undefined,
      });
      setEditTarget(null);
      setBanner({ type: "success", text: t("settingsCenter.payments.methodUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleSetPrimary = async (methodId: string) => {
    setBanner(null);
    try {
      await primaryMutation.mutateAsync(methodId);
      setBanner({ type: "success", text: t("settingsCenter.payments.primaryUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBanner(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      setBanner({ type: "success", text: t("rewards.withdraw.methodDeactivated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={
            banner.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-800"
              : "flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          }
        >
          {banner.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Security Guard Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-xs text-blue-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>{t("settingsCenter.payments.securityNotice")}</p>
      </div>

      {/* Payout Methods List & Management */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4 text-brand-teal" />
              {t("settingsCenter.payments.title")}
            </CardTitle>
            <CardDescription>{t("settingsCenter.payments.desc")}</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="teal"
              onClick={() => setShowAddForm((v) => !v)}
            >
              <Plus className="h-3.5 w-3.5" />
              {t("rewards.withdraw.addMethodButton")}
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to="/dashboard/rewards/withdraw">
                <ExternalLink className="h-3.5 w-3.5" />
                {t("settingsCenter.payments.openWithdrawPage")}
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAddForm && (
            <form
              onSubmit={(e) => void handleAddMethod(e)}
              className="space-y-4 rounded-xl border border-border bg-brand-surface p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pm-type">{t("rewards.withdraw.methodTypeLabel")}</Label>
                  <select
                    id="pm-type"
                    value={methodType}
                    onChange={(e) => {
                      const next = e.target.value as "ewallet" | "bank";
                      setMethodType(next);
                      setProvider(next === "bank" ? "bank_transfer" : "gopay");
                    }}
                    className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
                  >
                    <option value="ewallet">{t("rewards.withdraw.ewalletOption")}</option>
                    <option value="bank">{t("rewards.withdraw.bankOption")}</option>
                  </select>
                </div>

                {methodType === "ewallet" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="pm-provider">{t("rewards.withdraw.providerLabel")}</Label>
                    <select
                      id="pm-provider"
                      value={provider}
                      onChange={(e) =>
                        setProvider(e.target.value as "gopay" | "dana" | "ovo" | "shopeepay")
                      }
                      className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
                    >
                      <option value="gopay">GoPay</option>
                      <option value="dana">DANA</option>
                      <option value="ovo">OVO</option>
                      <option value="shopeepay">ShopeePay</option>
                    </select>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="pm-bank">{t("rewards.withdraw.bankNameLabel")}</Label>
                    <Input
                      id="pm-bank"
                      required
                      value={bankCode}
                      onChange={(e) => setBankCode(e.target.value)}
                      placeholder="BCA / BRI / BNI / Mandiri"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="pm-holder">{t("rewards.withdraw.accountNameLabel")}</Label>
                  <Input
                    id="pm-holder"
                    required
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pm-number">{t("rewards.withdraw.accountNumberLabel")}</Label>
                  <Input
                    id="pm-number"
                    required
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="0812xxxxxxxx / 1234567890"
                  />
                </div>
              </div>
              <p className="text-[11px] text-brand-muted">{t("rewards.withdraw.accountNumberHint")}</p>
              <div className="flex gap-2">
                <Button type="submit" size="sm" variant="teal" disabled={addMutation.isPending}>
                  {addMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t("rewards.withdraw.saveMethodButton")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAddForm(false)}
                >
                  {t("actions.cancel")}
                </Button>
              </div>
            </form>
          )}

          {isLoading ? (
            <p className="text-xs text-brand-muted">{t("status.loading")}</p>
          ) : methods.length === 0 ? (
            <p className="text-sm text-brand-muted">{t("rewards.withdraw.noMethods")}</p>
          ) : (
            <div className="space-y-3">
              {methods.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold uppercase text-brand-ink">
                        {m.provider === "bank_transfer" ? m.bank_code || "BANK" : m.provider}
                      </span>
                      {m.is_primary && (
                        <Badge variant="teal">
                          <Star className="h-3 w-3" />
                          {t("settingsCenter.payments.primaryBadge")}
                        </Badge>
                      )}
                      <Badge variant={m.is_verified ? "purple" : "outline"}>
                        {m.is_verified
                          ? t("settingsCenter.payments.verifiedBadge")
                          : t("settingsCenter.payments.unverifiedBadge")}
                      </Badge>
                    </div>
                    <p className="text-xs text-brand-muted">
                      {m.account_name} ·{" "}
                      <span className="font-mono font-semibold text-brand-ink">
                        {m.account_number_masked}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!m.is_primary && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={primaryMutation.isPending}
                        onClick={() => void handleSetPrimary(m.id)}
                      >
                        <Star className="h-3.5 w-3.5" />
                        {t("settingsCenter.payments.setPrimaryButton")}
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setEditTarget(m);
                        setEditName(m.account_name);
                        setEditBank(m.bank_code ?? "");
                        setEditNumber("");
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {t("settingsCenter.payments.editButton")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      onClick={() => setDeleteTarget(m)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t("settingsCenter.payments.deleteButton")}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Payout Method Modal */}
      <Dialog open={Boolean(editTarget)} onOpenChange={(o) => !o && setEditTarget(null)}>
        <DialogContent className="max-w-md">
          <DialogTitle>{t("settingsCenter.payments.editDialogTitle")}</DialogTitle>
          <DialogDescription>{t("settingsCenter.payments.editDialogDesc")}</DialogDescription>
          <form onSubmit={(e) => void handleEditSave(e)} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="edit-pm-name">{t("rewards.withdraw.accountNameLabel")}</Label>
              <Input
                id="edit-pm-name"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            {editTarget?.method_type === "bank" && (
              <div className="space-y-1.5">
                <Label htmlFor="edit-pm-bank">{t("rewards.withdraw.bankNameLabel")}</Label>
                <Input
                  id="edit-pm-bank"
                  required
                  value={editBank}
                  onChange={(e) => setEditBank(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="edit-pm-num">
                {t("settingsCenter.payments.newAccountNumberOptional")}
              </Label>
              <Input
                id="edit-pm-num"
                value={editNumber}
                onChange={(e) => setEditNumber(e.target.value)}
                placeholder={editTarget?.account_number_masked ?? ""}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={updateMutation.isPending}>
                {updateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={t("settingsCenter.payments.deleteDialogTitle")}
        description={t("settingsCenter.payments.deleteDialogDesc")}
        destructive
        loading={deleteMutation.isPending}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
