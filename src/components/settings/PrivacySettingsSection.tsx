import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Save,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import {
  useDeletionRequests,
  usePrivacyIntegrations,
  useUpdateUserSettings,
} from "@/hooks/useSettings";
import { settingsService, type UserSettingsRow } from "@/services/settings.service";

interface PrivacySettingsSectionProps {
  settings: UserSettingsRow;
}

export function PrivacySettingsSection({ settings }: PrivacySettingsSectionProps) {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data: integrations, refetch: refetchIntegrations } = usePrivacyIntegrations(
    userId ?? undefined,
  );
  const { data: deletionRequests = [], refetch: refetchDeletions } = useDeletionRequests(
    userId ?? undefined,
  );
  const updateSettings = useUpdateUserSettings(userId ?? undefined);

  const [profileVisibility, setProfileVisibility] = useState(settings.profile_visibility);
  const [portfolioPublic, setPortfolioPublic] = useState(false);
  const [leaderboardVisible, setLeaderboardVisible] = useState(true);
  const [xpVisibility, setXpVisibility] = useState(settings.xp_visibility);
  const [communityVisibility, setCommunityVisibility] = useState(
    settings.community_profile_visibility,
  );
  const [mentorAccess, setMentorAccess] = useState(settings.mentor_data_access);

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState("");
  const [submittingDelete, setSubmittingDelete] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!integrations) return;
    setPortfolioPublic(integrations.portfolioIsPublic);
    setLeaderboardVisible(integrations.showOnLeaderboard);
  }, [integrations]);

  const locale = i18n.language === "id" ? "id-ID" : "en-US";
  const pendingDeletion = deletionRequests.find((r) => r.status === "pending") ?? null;

  const handleSavePrivacy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setBanner(null);
    try {
      await updateSettings.mutateAsync({
        profile_visibility: profileVisibility,
        xp_visibility: xpVisibility,
        community_profile_visibility: communityVisibility,
        mentor_data_access: mentorAccess,
      });

      if (integrations?.hasPortfolio) {
        await settingsService.setPortfolioPublic(userId, portfolioPublic);
      }
      await settingsService.setLeaderboardVisibility(userId, leaderboardVisible);
      await refetchIntegrations();
      setBanner({ type: "success", text: t("settingsCenter.savedBanner") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadData = async () => {
    if (!userId) return;
    setExporting(true);
    setBanner(null);
    try {
      const payload = await settingsService.exportPersonalData(userId);
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mycareer-journey-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setBanner({ type: "success", text: t("settingsCenter.privacy.exportSuccess") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    } finally {
      setExporting(false);
    }
  };

  const handleRequestDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSubmittingDelete(true);
    setBanner(null);
    try {
      await settingsService.requestAccountDeletion(userId, deleteReason);
      setDeleteReason("");
      setDeleteDialogOpen(false);
      await refetchDeletions();
      setBanner({ type: "success", text: t("settingsCenter.privacy.deleteRequestedSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    } finally {
      setSubmittingDelete(false);
    }
  };

  const handleCancelDeletion = async () => {
    if (!userId || !pendingDeletion) return;
    setBanner(null);
    try {
      await settingsService.cancelAccountDeletion(userId, pendingDeletion.id);
      await refetchDeletions();
      setBanner({ type: "success", text: t("settingsCenter.privacy.deleteCancelledSuccess") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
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

      {/* Visibility Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Eye className="h-4 w-4 text-brand-teal" />
            {t("settingsCenter.privacy.visibilityTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.privacy.visibilityDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSavePrivacy(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="priv-prof">{t("settingsCenter.privacy.profileVisibilityLabel")}</Label>
                <select
                  id="priv-prof"
                  value={profileVisibility}
                  onChange={(e) =>
                    setProfileVisibility(e.target.value as UserSettingsRow["profile_visibility"])
                  }
                  className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
                >
                  {(["public", "members_only", "private"] as const).map((v) => (
                    <option key={v} value={v}>
                      {t(`settingsCenter.privacy.visibilityOptions.${v}`)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="priv-mentor">{t("settingsCenter.privacy.mentorAccessLabel")}</Label>
                <select
                  id="priv-mentor"
                  value={mentorAccess}
                  onChange={(e) =>
                    setMentorAccess(e.target.value as UserSettingsRow["mentor_data_access"])
                  }
                  className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
                >
                  {(["none", "summary_only", "full_progress"] as const).map((v) => (
                    <option key={v} value={v}>
                      {t(`settingsCenter.privacy.mentorAccessOptions.${v}`)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-start gap-2.5 rounded-xl border border-border bg-brand-surface p-3.5 text-xs text-brand-ink">
                <input
                  type="checkbox"
                  checked={portfolioPublic}
                  disabled={!integrations?.hasPortfolio}
                  onChange={(e) => setPortfolioPublic(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <div>
                  <p className="font-medium">
                    {t("settingsCenter.privacy.portfolioVisibilityToggle")}
                  </p>
                  {!integrations?.hasPortfolio && (
                    <p className="mt-0.5 text-[11px] text-brand-muted">
                      {t("settingsCenter.privacy.portfolioNotCreatedHint")}
                    </p>
                  )}
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-border bg-brand-surface p-3.5 text-xs text-brand-ink">
                <input
                  type="checkbox"
                  checked={leaderboardVisible}
                  onChange={(e) => setLeaderboardVisible(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span className="font-medium">{t("settingsCenter.privacy.leaderboardToggle")}</span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-border bg-brand-surface p-3.5 text-xs text-brand-ink">
                <input
                  type="checkbox"
                  checked={xpVisibility}
                  onChange={(e) => setXpVisibility(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span className="font-medium">{t("settingsCenter.privacy.xpVisibilityToggle")}</span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-border bg-brand-surface p-3.5 text-xs text-brand-ink">
                <input
                  type="checkbox"
                  checked={communityVisibility}
                  onChange={(e) => setCommunityVisibility(e.target.checked)}
                  className="mt-0.5 h-4 w-4"
                />
                <span className="font-medium">
                  {t("settingsCenter.privacy.communityVisibilityToggle")}
                </span>
              </label>
            </div>

            <Button type="submit" variant="teal" disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {t("settingsCenter.privacy.savePrivacyButton")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Download Personal Data & Account Deletion */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("settingsCenter.privacy.dataControlTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-border bg-brand-surface p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-brand-ink">
                {t("settingsCenter.privacy.exportTitle")}
              </p>
              <p className="mt-0.5 text-xs text-brand-muted">
                {t("settingsCenter.privacy.exportDesc")}
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={exporting}
              onClick={() => void handleDownloadData()}
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {t("settingsCenter.privacy.exportButton")}
            </Button>
          </div>

          <div className="space-y-3 rounded-xl border border-red-200 bg-red-50/60 p-4">
            <div>
              <p className="text-sm font-bold text-red-700">
                {t("settingsCenter.privacy.deleteTitle")}
              </p>
              <p className="mt-0.5 text-xs text-red-700">
                {t("settingsCenter.privacy.deleteDesc")}
              </p>
            </div>

            {pendingDeletion ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-card p-3 text-xs">
                <span className="font-semibold text-red-700">
                  {t("settingsCenter.privacy.deletePendingBanner", {
                    date: new Date(pendingDeletion.requested_at).toLocaleDateString(locale),
                  })}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleCancelDeletion()}
                >
                  {t("settingsCenter.privacy.cancelDeletionButton")}
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="destructive"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                {t("settingsCenter.privacy.requestDeletionButton")}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Account Deletion Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle>{t("settingsCenter.privacy.deleteDialogTitle")}</DialogTitle>
          <DialogDescription>{t("settingsCenter.privacy.deleteDialogDesc")}</DialogDescription>
          <form onSubmit={(e) => void handleRequestDeletion(e)} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="del-reason">{t("settingsCenter.privacy.deleteReasonLabel")}</Label>
              <Input
                id="del-reason"
                required
                minLength={5}
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteDialogOpen(false)}
                disabled={submittingDelete}
              >
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="destructive" disabled={submittingDelete}>
                {submittingDelete && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("settingsCenter.privacy.requestDeletionButton")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
