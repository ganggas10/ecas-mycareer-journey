import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  CheckCircle2,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  MailCheck,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useAuth } from "@/hooks/useAuth";
import {
  useAuthSecurityInfo,
  useLoginActivities,
  useUpdateUserSettings,
} from "@/hooks/useSettings";
import { authService, mapAuthErrorKey } from "@/services/auth.service";
import {
  getCurrentDeviceFingerprint,
  settingsService,
  type UserSettingsRow,
} from "@/services/settings.service";

interface SecuritySettingsSectionProps {
  settings: UserSettingsRow;
}

export function SecuritySettingsSection({ settings }: SecuritySettingsSectionProps) {
  const { t, i18n } = useTranslation();
  const { userId, email, roles, signOut } = useAuth();
  const { data: secInfo, refetch: refetchSec } = useAuthSecurityInfo(userId ?? undefined);
  const { data: sessions = [], refetch: refetchSessions } = useLoginActivities(userId ?? undefined);
  const updateSettings = useUpdateUserSettings(userId ?? undefined);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [resendingVerif, setResendingVerif] = useState(false);

  // Real Supabase MFA (TOTP) enrollment state
  const [enrollingMfa, setEnrollingMfa] = useState(false);
  const [mfaEnrollment, setMfaEnrollment] = useState<{
    factorId: string;
    qrCode: string;
    secret: string;
  } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [verifyingMfa, setVerifyingMfa] = useState(false);

  const [loginAlerts, setLoginAlerts] = useState(settings.login_activity_alerts);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const locale = i18n.language === "id" ? "id-ID" : "en-US";
  const currentFp = getCurrentDeviceFingerprint();
  const verifiedFactors = (secInfo?.mfaFactors ?? []).filter((f) => f.status === "verified");

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    if (newPassword.length < 8) {
      setBanner({ type: "error", text: t("validation.passwordMin") });
      return;
    }
    if (newPassword !== confirmPassword) {
      setBanner({ type: "error", text: t("validation.passwordMismatch") });
      return;
    }
    setSavingPw(true);
    try {
      await authService.updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setBanner({ type: "success", text: t("settingsPage.passwordUpdated") });
    } catch (err) {
      setBanner({ type: "error", text: t(mapAuthErrorKey(err)) });
    } finally {
      setSavingPw(false);
    }
  };

  const handleResendVerification = async () => {
    if (!email) return;
    setResendingVerif(true);
    setBanner(null);
    try {
      await authService.resendVerificationEmail(email);
      setBanner({ type: "success", text: t("settingsCenter.security.verificationResent") });
    } catch (err) {
      setBanner({ type: "error", text: t(mapAuthErrorKey(err)) });
    } finally {
      setResendingVerif(false);
    }
  };

  const handleStartMfaEnroll = async () => {
    setEnrollingMfa(true);
    setBanner(null);
    try {
      const data = await authService.enrollTotpMfa();
      setMfaEnrollment({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch {
      setBanner({ type: "error", text: t("settingsCenter.security.mfaUnavailable") });
    } finally {
      setEnrollingMfa(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaEnrollment) return;
    setVerifyingMfa(true);
    setBanner(null);
    try {
      await authService.verifyTotpMfa(mfaEnrollment.factorId, mfaCode);
      setMfaEnrollment(null);
      setMfaCode("");
      await refetchSec();
      setBanner({ type: "success", text: t("settingsCenter.security.mfaActivatedSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    } finally {
      setVerifyingMfa(false);
    }
  };

  const handleDisableMfa = async (factorId: string) => {
    setBanner(null);
    try {
      await authService.unenrollMfa(factorId);
      await refetchSec();
      setBanner({ type: "success", text: t("settingsCenter.security.mfaDisabledSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleToggleLoginAlerts = async (checked: boolean) => {
    setLoginAlerts(checked);
    setBanner(null);
    try {
      await updateSettings.mutateAsync({ login_activity_alerts: checked });
      setBanner({ type: "success", text: t("settingsCenter.savedBanner") });
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    }
  };

  const handleRevokeSession = async (activityId: string) => {
    if (!userId) return;
    try {
      await settingsService.revokeLoginActivity(userId, activityId);
      await refetchSessions();
    } catch {
      setBanner({ type: "error", text: t("status.errorGeneric") });
    }
  };

  const handleLogoutAllDevices = async () => {
    setLoggingOutAll(true);
    try {
      if (userId) {
        await settingsService.revokeAllLoginActivities(userId).catch(() => {});
      }
      await authService.signOutAllDevices();
      await signOut();
    } catch {
      setLoggingOutAll(false);
      setLogoutAllOpen(false);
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

      {/* Email Verification & Account Roles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MailCheck className="h-4 w-4 text-brand-teal" />
            {t("settingsCenter.security.verificationTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-brand-ink">{email}</span>
              <Badge variant={secInfo?.emailConfirmedAt ? "teal" : "warning"}>
                {secInfo?.emailConfirmedAt
                  ? t("settingsCenter.security.verifiedBadge")
                  : t("settingsCenter.security.unverifiedBadge")}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-brand-muted">{t("settingsPage.rolesLabel")}:</span>
              {roles.map((r) => (
                <Badge key={r} variant={r === "admin" ? "purple" : "outline"}>
                  {r}
                </Badge>
              ))}
            </div>
          </div>
          {!secInfo?.emailConfirmedAt && email && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={resendingVerif}
              onClick={() => void handleResendVerification()}
            >
              {resendingVerif && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {t("settingsCenter.security.resendVerification")}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4 text-brand-navy" />
            {t("settingsPage.passwordTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handlePasswordUpdate(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="set-pw">{t("auth.newPasswordLabel")}</Label>
                <Input
                  id="set-pw"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={t("auth.passwordPlaceholder")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-pw2">{t("auth.confirmPasswordLabel")}</Label>
                <Input
                  id="set-pw2"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t("auth.confirmPasswordPlaceholder")}
                />
              </div>
            </div>
            <Button type="submit" variant="teal" disabled={savingPw}>
              {savingPw && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("auth.updatePasswordButton")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Real Supabase MFA (TOTP) */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Smartphone className="h-4 w-4 text-brand-purple" />
              {t("settingsCenter.security.mfaTitle")}
            </CardTitle>
            <Badge variant={verifiedFactors.length > 0 ? "teal" : "outline"}>
              {verifiedFactors.length > 0
                ? t("settingsCenter.security.mfaEnabled")
                : t("settingsCenter.security.mfaDisabled")}
            </Badge>
          </div>
          <CardDescription>{t("settingsCenter.security.mfaDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {verifiedFactors.length > 0 ? (
            <div className="space-y-2">
              {verifiedFactors.map((f) => (
                <div
                  key={f.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-brand-surface p-3.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-brand-ink">{f.friendlyName || "Authenticator"}</p>
                    <p className="text-brand-muted uppercase">{f.factorType}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => void handleDisableMfa(f.id)}
                  >
                    {t("settingsCenter.security.mfaDisableButton")}
                  </Button>
                </div>
              ))}
            </div>
          ) : mfaEnrollment ? (
            <form onSubmit={(e) => void handleVerifyMfa(e)} className="space-y-4">
              <p className="text-xs text-brand-muted">{t("settingsCenter.security.mfaScanHint")}</p>
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <img
                  src={mfaEnrollment.qrCode}
                  alt="2FA QR Code"
                  className="h-40 w-40 rounded-xl border border-border bg-white p-2"
                />
                <div className="space-y-2 text-xs">
                  <p className="font-semibold text-brand-ink">
                    {t("settingsCenter.security.mfaSecretLabel")}:
                  </p>
                  <code className="block break-all rounded-lg border border-border bg-brand-surface px-3 py-2 font-mono text-brand-ink">
                    {mfaEnrollment.secret}
                  </code>
                </div>
              </div>
              <div className="max-w-xs space-y-1.5">
                <Label htmlFor="mfa-code">{t("settingsCenter.security.mfaCodeLabel")}</Label>
                <Input
                  id="mfa-code"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  placeholder="123456"
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" variant="teal" disabled={verifyingMfa}>
                  {verifyingMfa && <Loader2 className="h-4 w-4 animate-spin" />}
                  {t("settingsCenter.security.mfaVerifyButton")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setMfaEnrollment(null);
                    setMfaCode("");
                  }}
                >
                  {t("actions.cancel")}
                </Button>
              </div>
            </form>
          ) : (
            <Button
              type="button"
              variant="outline"
              disabled={enrollingMfa}
              onClick={() => void handleStartMfaEnroll()}
            >
              {enrollingMfa && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("settingsCenter.security.mfaEnableButton")}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Login Activity Alerts + Real Sessions & Devices */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-brand-teal" />
                {t("settingsCenter.security.sessionsTitle")}
              </CardTitle>
              <CardDescription>{t("settingsCenter.security.sessionsDesc")}</CardDescription>
            </div>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => setLogoutAllOpen(true)}
            >
              <LogOut className="h-3.5 w-3.5" />
              {t("settingsCenter.security.logoutAllButton")}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <label className="flex items-start gap-2.5 rounded-xl border border-border bg-brand-surface p-3.5 text-xs text-brand-ink">
            <input
              type="checkbox"
              checked={loginAlerts}
              onChange={(e) => void handleToggleLoginAlerts(e.target.checked)}
              className="mt-0.5 h-4 w-4"
            />
            <span className="font-medium">{t("settingsCenter.security.alertsToggle")}</span>
          </label>

          {sessions.length === 0 ? (
            <p className="text-xs text-brand-muted">{t("settingsCenter.security.noSessions")}</p>
          ) : (
            <div className="space-y-2.5">
              {sessions.map((s) => {
                const isCurrent = s.session_fingerprint === currentFp && s.is_active;
                return (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <Laptop className="h-4 w-4 shrink-0 text-brand-teal" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-brand-ink">{s.device_label}</span>
                          {isCurrent && (
                            <Badge variant="teal">
                              {t("settingsCenter.security.currentDeviceBadge")}
                            </Badge>
                          )}
                          <Badge variant={s.is_active ? "outline" : "destructive"}>
                            {s.is_active
                              ? t("settingsCenter.security.activeSessionBadge")
                              : t("settingsCenter.security.revokedSessionBadge")}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-brand-muted">
                          {new Date(s.last_seen_at).toLocaleString(locale)}
                        </p>
                      </div>
                    </div>
                    {s.is_active && !isCurrent && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void handleRevokeSession(s.id)}
                      >
                        {t("settingsCenter.security.revokeButton")}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={logoutAllOpen}
        onOpenChange={setLogoutAllOpen}
        title={t("settingsCenter.security.logoutAllTitle")}
        description={t("settingsCenter.security.logoutAllDesc")}
        destructive
        loading={loggingOutAll}
        onConfirm={() => void handleLogoutAllDevices()}
      />
    </div>
  );
}
