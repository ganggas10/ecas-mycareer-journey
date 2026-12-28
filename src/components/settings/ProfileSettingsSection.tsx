import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle2, Loader2, Mail, Save, User } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ProfilePhotoUploader } from "@/components/profile/ProfilePhotoUploader";
import { useAuth } from "@/hooks/useAuth";
import { profileService } from "@/services/profile.service";
import { authService, mapAuthErrorKey } from "@/services/auth.service";
import type { ExperienceLevel } from "@/types/auth";

export function ProfileSettingsSection() {
  const { t } = useTranslation();
  const { userId, email, profile, refreshAuth } = useAuth();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [occupation, setOccupation] = useState("");
  const [location, setLocation] = useState("");
  const [careerGoal, setCareerGoal] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("no_experience");
  const [bio, setBio] = useState("");

  const [newEmail, setNewEmail] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name || "");
    setUsername(profile.username || "");
    setEducationLevel(profile.education_level || "");
    setOccupation(profile.occupation || "");
    setLocation(profile.location || "");
    setCareerGoal(profile.career_goal || "");
    setExperienceLevel(profile.experience_level || "no_experience");
    setBio(profile.bio || "");
  }, [profile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSavingProfile(true);
    setBanner(null);
    try {
      const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "") || null;
      await profileService.updateProfileFields(userId, {
        full_name: fullName.trim(),
        username: cleanUsername,
        education_level: educationLevel.trim(),
        occupation: occupation.trim(),
        location: location.trim(),
        career_goal: careerGoal.trim(),
        experience_level: experienceLevel,
        bio: bio.trim(),
      });
      await refreshAuth();
      setBanner({ type: "success", text: t("settingsCenter.savedBanner") });
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      setBanner({
        type: "error",
        text: msg.includes("duplicate") || msg.includes("unique")
          ? t("profilePage.usernameTaken")
          : t("status.errorGeneric"),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@") || cleaned === (email ?? "").toLowerCase()) {
      setBanner({ type: "error", text: t("settingsCenter.profile.invalidEmail") });
      return;
    }
    setSavingEmail(true);
    setBanner(null);
    try {
      await authService.updateEmail(cleaned);
      setNewEmail("");
      setBanner({ type: "success", text: t("settingsCenter.profile.emailSentSuccess") });
    } catch (err) {
      setBanner({ type: "error", text: t(mapAuthErrorKey(err)) });
    } finally {
      setSavingEmail(false);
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

      {/* Profile Photo Upload, Crop & Remove */}
      <ProfilePhotoUploader compact />

      {/* Core Profile Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-4 w-4 text-brand-teal" />
            {t("settingsCenter.profile.infoTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.profile.infoDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="set-full-name">{t("onboarding.fullNameLabel")}</Label>
                <Input
                  id="set-full-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-username">{t("profilePage.usernameLabel")}</Label>
                <Input
                  id="set-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username-anda"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-edu">{t("onboarding.educationLabel")}</Label>
                <Input
                  id="set-edu"
                  value={educationLevel}
                  onChange={(e) => setEducationLevel(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-occ">{t("onboarding.occupationLabel")}</Label>
                <Input
                  id="set-occ"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-loc">{t("onboarding.locationLabel")}</Label>
                <Input
                  id="set-loc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-exp">{t("onboarding.steps.experience")}</Label>
                <select
                  id="set-exp"
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                  className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
                >
                  <option value="no_experience">
                    {t("onboarding.experienceOptions.no_experience.label")}
                  </option>
                  <option value="beginner">
                    {t("onboarding.experienceOptions.beginner.label")}
                  </option>
                  <option value="intermediate">
                    {t("onboarding.experienceOptions.intermediate.label")}
                  </option>
                  <option value="experienced">
                    {t("onboarding.experienceOptions.experienced.label")}
                  </option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-goal">{t("onboarding.steps.goals")}</Label>
              <Input
                id="set-goal"
                value={careerGoal}
                onChange={(e) => setCareerGoal(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="set-bio">{t("profilePage.bioLabel")}</Label>
              <Textarea
                id="set-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            <Button type="submit" variant="teal" disabled={savingProfile}>
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {t("actions.save")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Change Email via Supabase Verification */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4 text-brand-navy" />
            {t("settingsCenter.profile.emailTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.profile.emailDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleChangeEmail(e)} className="space-y-4">
            <p className="text-xs text-brand-muted">
              {t("settingsCenter.profile.currentEmail")}:{" "}
              <strong className="text-brand-ink">{email ?? "—"}</strong>
            </p>
            <div className="max-w-md space-y-1.5">
              <Label htmlFor="set-new-email">{t("settingsCenter.profile.newEmailLabel")}</Label>
              <Input
                id="set-new-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="emailbaru@domain.com"
              />
            </div>
            <Button type="submit" variant="outline" disabled={savingEmail}>
              {savingEmail && <Loader2 className="h-4 w-4 animate-spin" />}
              {t("settingsCenter.profile.changeEmailButton")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
