import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ProfilePhotoUploader } from "@/components/profile/ProfilePhotoUploader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import { profileService } from "@/services/profile.service";
import type { ExperienceLevel } from "@/types/auth";

export default function ProfilePage() {
  const { t } = useTranslation();
  const { userId, refreshAuth } = useAuth();
  const { data: profile, isLoading, refetch } = useProfile();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [occupation, setOccupation] = useState("");
  const [location, setLocation] = useState("");
  const [careerGoal, setCareerGoal] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("no_experience");
  const [bio, setBio] = useState("");

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setUsername(profile.username || "");
      setEducationLevel(profile.education_level || "");
      setOccupation(profile.occupation || "");
      setLocation(profile.location || "");
      setCareerGoal(profile.career_goal || "");
      setExperienceLevel(profile.experience_level || "no_experience");
      setBio(profile.bio || "");
    }
  }, [profile]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) return;
    setSaving(true);
    setSuccessMsg("");
    setErrorMsg("");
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
      await Promise.all([refetch(), refreshAuth()]);
      setSuccessMsg(t("profilePage.saveSuccess"));
    } catch (err) {
      const msg = err instanceof Error ? err.message.toLowerCase() : "";
      if (msg.includes("duplicate") || msg.includes("unique")) {
        setErrorMsg(t("profilePage.usernameTaken"));
      } else {
        setErrorMsg(t("status.errorGeneric"));
      }
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) return <LoadingSpinner />;

  return (
    <div>
      <PageHeader
        eyebrow={t("profilePage.eyebrow")}
        title={t("profilePage.title")}
        description={t("profilePage.subtitle")}
      />

      <div className="container max-w-3xl space-y-6 py-8">
        {errorMsg && (
          <div role="alert" className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 rounded-lg border border-brand-teal/30 bg-brand-teal/10 p-3.5 text-xs text-brand-navy">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-teal" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Profile Photo Manager (Upload, Crop, Preview, Replace, Remove) */}
        <ProfilePhotoUploader onUpdated={() => void refetch()} />

        {/* Profile Form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("nav.profile")}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pf-name">{t("onboarding.fullNameLabel")}</Label>
                  <Input
                    id="pf-name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pf-username">{t("profilePage.usernameLabel")}</Label>
                  <Input
                    id="pf-username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t("profilePage.usernamePlaceholder")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pf-edu">{t("onboarding.educationLabel")}</Label>
                  <Input
                    id="pf-edu"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pf-occ">{t("onboarding.occupationLabel")}</Label>
                  <Input
                    id="pf-occ"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pf-loc">{t("onboarding.locationLabel")}</Label>
                  <Input
                    id="pf-loc"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pf-goal">{t("profilePage.careerGoalLabel")}</Label>
                  <Input
                    id="pf-goal"
                    value={careerGoal}
                    onChange={(e) => setCareerGoal(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pf-bio">{t("profilePage.bioLabel")}</Label>
                <Textarea
                  id="pf-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <Button type="submit" variant="navy" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {t("actions.save")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
