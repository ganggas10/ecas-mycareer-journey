import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle2, Globe, Loader2, Lock, LogOut, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ProfilePhotoUploader } from "@/components/profile/ProfilePhotoUploader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import { profileService } from "@/services/profile.service";
import { authService, mapAuthErrorKey } from "@/services/auth.service";
import type { SupportedLanguage } from "@/types/auth";

export default function SettingsPage() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const { userId, email, roles, refreshAuth, signOut } = useAuth();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingLang, setSavingLang] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  async function handleLanguageChange(lang: SupportedLanguage) {
    setSavingLang(true);
    setSuccess("");
    setError("");
    try {
      await setLanguage(lang);
      if (userId) {
        await profileService.updateProfileFields(userId, { preferred_language: lang });
        await refreshAuth();
      }
      setSuccess(t("settingsPage.languageSaved"));
    } catch {
      setError(t("status.errorGeneric"));
    } finally {
      setSavingLang(false);
    }
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSuccess("");
    setError("");
    if (newPassword.length < 8) {
      setError(t("validation.passwordMin"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t("validation.passwordMismatch"));
      return;
    }
    setSavingPw(true);
    try {
      await authService.updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setSuccess(t("settingsPage.passwordUpdated"));
    } catch (err) {
      setError(t(mapAuthErrorKey(err)));
    } finally {
      setSavingPw(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={t("settingsPage.eyebrow")}
        title={t("settingsPage.title")}
        description={t("settingsPage.subtitle")}
      />

      <div className="container max-w-3xl space-y-6 py-8">
        {error && (
          <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 rounded-lg border border-brand-teal/30 bg-brand-teal/10 p-3.5 text-xs text-brand-navy">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-teal" />
            <span>{success}</span>
          </div>
        )}

        {/* Profile Photo Management */}
        <ProfilePhotoUploader compact />

        {/* Language Preference */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Globe className="h-4 w-4 text-brand-teal" />
              {t("settingsPage.languageTitle")}
            </CardTitle>
            <CardDescription>{t("settingsPage.languageDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            {(["id", "en"] as const).map((lang) => (
              <Button
                key={lang}
                type="button"
                variant={language === lang ? "navy" : "outline"}
                disabled={savingLang}
                onClick={() => void handleLanguageChange(lang)}
              >
                {lang === "id" ? "Bahasa Indonesia (ID)" : "English (EN)"}
              </Button>
            ))}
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

        {/* Account & Roles Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-brand-purple" />
              {t("settingsPage.accountTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-brand-ink">{email}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-brand-muted">{t("settingsPage.rolesLabel")}:</span>
                {roles.map((r) => (
                  <Badge key={r} variant={r === "admin" ? "purple" : "teal"}>
                    {r}
                  </Badge>
                ))}
              </div>
            </div>
            <Button variant="outline" onClick={() => void signOut()}>
              <LogOut className="h-4 w-4" />
              {t("nav.logout")}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
