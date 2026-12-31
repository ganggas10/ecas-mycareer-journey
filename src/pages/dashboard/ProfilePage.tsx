import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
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
import type {
  ExperienceLevel,
  ProfileEducationItem,
  ProfileExperienceItem,
} from "@/types/auth";

export default function ProfilePage() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { userId, refreshAuth } = useAuth();
  const { data: profile, isLoading, refetch } = useProfile();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [educationLevel, setEducationLevel] = useState("");
  const [occupation, setOccupation] = useState("");
  const [location, setLocation] = useState("");
  const [careerGoal, setCareerGoal] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("no_experience");
  const [skillsText, setSkillsText] = useState("");
  const [bio, setBio] = useState("");
  const [educations, setEducations] = useState<ProfileEducationItem[]>([]);
  const [experiences, setExperiences] = useState<ProfileExperienceItem[]>([]);

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || "");
      setUsername(profile.username || "");
      setPhone(profile.phone || "");
      setEducationLevel(profile.education_level || "");
      setOccupation(profile.occupation || "");
      setLocation(profile.location || "");
      setCareerGoal(profile.career_goal || "");
      setExperienceLevel(profile.experience_level || "no_experience");
      setSkillsText(
        Array.isArray(profile.skills)
          ? profile.skills.filter((s): s is string => typeof s === "string").join(", ")
          : "",
      );
      setBio(profile.bio || "");
      setEducations(
        Array.isArray(profile.educations)
          ? (profile.educations as unknown as ProfileEducationItem[])
          : [],
      );
      setExperiences(
        Array.isArray(profile.experiences)
          ? (profile.experiences as unknown as ProfileExperienceItem[])
          : [],
      );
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
      const cleanSkills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const cleanEducations = educations.filter((ed) => ed.school.trim() || ed.degree.trim());
      const cleanExperiences = experiences.filter((ex) => ex.title.trim() || ex.company.trim());

      await profileService.updateProfileFields(userId, {
        full_name: fullName.trim(),
        username: cleanUsername,
        phone: phone.trim(),
        education_level: educationLevel.trim(),
        occupation: occupation.trim(),
        location: location.trim(),
        career_goal: careerGoal.trim(),
        experience_level: experienceLevel,
        skills: cleanSkills,
        educations: cleanEducations,
        experiences: cleanExperiences,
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
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700"
          >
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

        <ProfilePhotoUploader onUpdated={() => void refetch()} />

        <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
          {/* Core Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("nav.profile")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
                    placeholder="nama-pengguna"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pf-phone">{t("company.fields.phone")}</Label>
                  <Input
                    id="pf-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+62 812..."
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pf-location">{t("onboarding.locationLabel")}</Label>
                  <Input
                    id="pf-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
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
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pf-occ">{t("onboarding.occupationLabel")}</Label>
                  <Input
                    id="pf-occ"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pf-exp">{t("onboarding.step2Title")}</Label>
                  <select
                    id="pf-exp"
                    value={experienceLevel}
                    onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    <option value="no_experience">{t("onboarding.experienceOptions.no_experience.label")}</option>
                    <option value="beginner">{t("onboarding.experienceOptions.beginner.label")}</option>
                    <option value="intermediate">{t("onboarding.experienceOptions.intermediate.label")}</option>
                    <option value="experienced">{t("onboarding.experienceOptions.experienced.label")}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pf-skills">{t("portfolio.skillsLabel")}</Label>
                <Input
                  id="pf-skills"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="HTML, CSS, Figma, Copywriting, Excel"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pf-goal">{t("onboarding.step4Title")}</Label>
                <Input
                  id="pf-goal"
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                />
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
            </CardContent>
          </Card>

          {/* Structured Education List */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap className="h-4 w-4 text-brand-teal" />
                {isId ? "Riwayat Pendidikan" : "Education History"}
              </CardTitle>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setEducations([...educations, { school: "", degree: "", field: "", year: "" }])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                {isId ? "Tambah" : "Add"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {educations.length === 0 ? (
                <p className="text-xs text-brand-muted">
                  {isId
                    ? "Belum ada riwayat pendidikan ditambahkan."
                    : "No education entries added yet."}
                </p>
              ) : (
                educations.map((ed, idx) => (
                  <div key={idx} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-9">
                    <Input
                      className="sm:col-span-3"
                      placeholder={isId ? "Institusi / Sekolah" : "School / University"}
                      value={ed.school}
                      onChange={(e) => {
                        const next = [...educations];
                        next[idx] = { ...ed, school: e.target.value };
                        setEducations(next);
                      }}
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder={isId ? "Jenjang (S1/SMK)" : "Degree"}
                      value={ed.degree}
                      onChange={(e) => {
                        const next = [...educations];
                        next[idx] = { ...ed, degree: e.target.value };
                        setEducations(next);
                      }}
                    />
                    <Input
                      className="sm:col-span-2"
                      placeholder={isId ? "Jurusan" : "Field"}
                      value={ed.field}
                      onChange={(e) => {
                        const next = [...educations];
                        next[idx] = { ...ed, field: e.target.value };
                        setEducations(next);
                      }}
                    />
                    <Input
                      className="sm:col-span-1"
                      placeholder="2024"
                      value={ed.year}
                      onChange={(e) => {
                        const next = [...educations];
                        next[idx] = { ...ed, year: e.target.value };
                        setEducations(next);
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-red-600"
                      onClick={() => setEducations(educations.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Structured Experience List */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Briefcase className="h-4 w-4 text-primary" />
                {isId ? "Pengalaman Kerja / Organisasi / Magang" : "Work & Project Experience"}
              </CardTitle>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setExperiences([
                    ...experiences,
                    { title: "", company: "", period: "", description: "" },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                {isId ? "Tambah" : "Add"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {experiences.length === 0 ? (
                <p className="text-xs text-brand-muted">
                  {isId
                    ? "Belum ada pengalaman ditambahkan (magang, organisasi, atau freelance juga dapat dicantumkan)."
                    : "No experience entries yet (internships, organizations, or freelance work welcome)."}
                </p>
              ) : (
                experiences.map((ex, idx) => (
                  <div key={idx} className="space-y-2 rounded-xl border border-border p-3">
                    <div className="grid gap-2 sm:grid-cols-7">
                      <Input
                        className="sm:col-span-2"
                        placeholder={isId ? "Posisi / Peran" : "Role"}
                        value={ex.title}
                        onChange={(e) => {
                          const next = [...experiences];
                          next[idx] = { ...ex, title: e.target.value };
                          setExperiences(next);
                        }}
                      />
                      <Input
                        className="sm:col-span-2"
                        placeholder={isId ? "Perusahaan / Organisasi" : "Organization"}
                        value={ex.company}
                        onChange={(e) => {
                          const next = [...experiences];
                          next[idx] = { ...ex, company: e.target.value };
                          setExperiences(next);
                        }}
                      />
                      <Input
                        className="sm:col-span-2"
                        placeholder="2024 – 2025"
                        value={ex.period}
                        onChange={(e) => {
                          const next = [...experiences];
                          next[idx] = { ...ex, period: e.target.value };
                          setExperiences(next);
                        }}
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-red-600"
                        onClick={() => setExperiences(experiences.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Textarea
                      rows={2}
                      placeholder={isId ? "Ringkasan kontribusi atau pencapaian..." : "Brief achievements..."}
                      value={ex.description}
                      onChange={(e) => {
                        const next = [...experiences];
                        next[idx] = { ...ex, description: e.target.value };
                        setExperiences(next);
                      }}
                    />
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Button type="submit" variant="teal" disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {t("actions.save")}
          </Button>
        </form>
      </div>
    </div>
  );
}
