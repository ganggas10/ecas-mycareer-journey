import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCompleteOnboarding, useProfile, useUserInterests } from "@/hooks/useProfile";
import { useLanguage } from "@/hooks/useLanguage";
import {
  createOnboardingStep1Schema,
  EXPERIENCE_KEYS,
  GOAL_KEYS,
  HOURS_KEYS,
  INTEREST_KEYS,
  LEARNING_STYLE_KEYS,
} from "@/lib/validations/onboarding.schema";
import type { ExperienceLevel, SupportedLanguage } from "@/types/auth";
import { cn } from "@/lib/utils";

const TOTAL_STEPS = 5;

export default function OnboardingPage() {
  const { t } = useTranslation();
  const { language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const { data: existingProfile, isLoading: profileLoading } = useProfile();
  const { data: existingInterests, isLoading: interestsLoading } = useUserInterests();
  const completeOnboarding = useCompleteOnboarding();

  const [step, setStep] = useState(1);
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [hydrated, setHydrated] = useState(false);

  const educationOptions = t("onboarding.educationOptions", { returnObjects: true }) as string[];

  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [educationLevel, setEducationLevel] = useState(educationOptions[1] || "SMA / SMK / Sederajat");
  const [occupation, setOccupation] = useState("");
  const [location, setLocation] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>("no_experience");
  const [interests, setInterests] = useState<string[]>([]);
  const [careerGoal, setCareerGoal] = useState<string>("find_job");
  const [weeklyHours, setWeeklyHours] = useState<string>("5_8");
  const [preferredLanguage, setPreferredLanguage] = useState<SupportedLanguage>(language);
  const [learningStyle, setLearningStyle] = useState<string>("hands_on");

  useEffect(() => {
    if (!profileLoading && !interestsLoading && !hydrated) {
      if (existingProfile) {
        if (existingProfile.full_name) setFullName(existingProfile.full_name);
        if (existingProfile.date_of_birth) setDateOfBirth(existingProfile.date_of_birth);
        if (existingProfile.education_level) setEducationLevel(existingProfile.education_level);
        if (existingProfile.occupation) setOccupation(existingProfile.occupation);
        if (existingProfile.location) setLocation(existingProfile.location);
        if (existingProfile.experience_level) setExperienceLevel(existingProfile.experience_level);
        if (existingProfile.career_goal) setCareerGoal(existingProfile.career_goal);
        if (existingProfile.preferred_language) {
          setPreferredLanguage(existingProfile.preferred_language);
        }
      }
      if (existingInterests && existingInterests.length > 0) {
        setInterests(existingInterests);
      }
      setHydrated(true);
    }
  }, [existingProfile, existingInterests, profileLoading, interestsLoading, hydrated]);

  function toggleInterest(key: string) {
    setInterests((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
    setStepErrors({});
  }

  function validateCurrentStep(): boolean {
    setStepErrors({});
    setServerError("");

    if (step === 1) {
      const schema = createOnboardingStep1Schema(t);
      const res = schema.safeParse({
        full_name: fullName,
        date_of_birth: dateOfBirth,
        education_level: educationLevel,
        occupation,
        location,
      });
      if (!res.success) {
        const nextErrs: Record<string, string> = {};
        for (const issue of res.error.issues) {
          const field = String(issue.path[0] || "form");
          if (!nextErrs[field]) nextErrs[field] = issue.message;
        }
        setStepErrors(nextErrs);
        return false;
      }
      return true;
    }

    if (step === 3 && interests.length === 0) {
      setStepErrors({ interests: t("onboarding.validation.selectInterest") });
      return false;
    }

    if (step === 4 && !careerGoal) {
      setStepErrors({ careerGoal: t("onboarding.validation.selectGoal") });
      return false;
    }

    return true;
  }

  function handleNext() {
    if (!validateCurrentStep()) return;
    setStep((prev) => Math.min(TOTAL_STEPS, prev + 1));
  }

  function handleBack() {
    setStepErrors({});
    setServerError("");
    setStep((prev) => Math.max(1, prev - 1));
  }

  async function handleFinish() {
    if (!validateCurrentStep()) return;
    setServerError("");

    const hoursLabel = t(`onboarding.hoursOptions.${weeklyHours}`);
    const styleLabel = t(`onboarding.styleOptions.${learningStyle}`);
    const goalLabel = t(`onboarding.goalOptions.${careerGoal}`);

    try {
      await completeOnboarding.mutateAsync({
        full_name: fullName.trim(),
        date_of_birth: dateOfBirth.trim() || null,
        education_level: educationLevel.trim(),
        occupation: occupation.trim(),
        location: location.trim(),
        experience_level: experienceLevel,
        interests,
        career_goal: goalLabel,
        preferred_language: preferredLanguage,
        learning_summary: `${hoursLabel} · ${styleLabel}`,
      });

      if (preferredLanguage !== language) {
        await setLanguage(preferredLanguage);
      }
      navigate("/dashboard", { replace: true });
    } catch {
      setServerError(t("onboarding.saveError"));
    }
  }

  const stepLabels = [
    t("onboarding.steps.personal"),
    t("onboarding.steps.experience"),
    t("onboarding.steps.interests"),
    t("onboarding.steps.goals"),
    t("onboarding.steps.preferences"),
  ];

  if (profileLoading || interestsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-white">
        <div className="container flex h-16 items-center justify-between">
          <Logo to="/" />
          <LanguageSwitcher />
        </div>
      </header>

      <main className="container max-w-3xl py-10">
        <div className="mb-6">
          <Badge variant="teal">
            <Sparkles className="h-3.5 w-3.5" />
            {t("onboarding.badge")}
          </Badge>
          <h1 className="mt-2.5 text-2xl font-extrabold text-brand-navy sm:text-3xl">
            {t("onboarding.title")}
          </h1>
          <p className="mt-1 text-sm text-brand-muted">{t("onboarding.subtitle")}</p>

          {/* Progress Bar & Step Indicators */}
          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-brand-navy">
              <span>{t("onboarding.stepCounter", { current: step, total: TOTAL_STEPS })}</span>
              <span>{Math.round((step / TOTAL_STEPS) * 100)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-brand-teal transition-all duration-300"
                style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
              />
            </div>

            <div className="mt-3 hidden grid-cols-5 gap-2 sm:grid">
              {stepLabels.map((label, idx) => {
                const sNum = idx + 1;
                const active = sNum === step;
                const done = sNum < step;
                return (
                  <div
                    key={label}
                    className={cn(
                      "flex items-center gap-1.5 text-xs font-medium",
                      active
                        ? "font-bold text-brand-navy"
                        : done
                          ? "text-brand-teal"
                          : "text-brand-muted"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                        done
                          ? "bg-brand-teal text-white"
                          : active
                            ? "bg-brand-navy text-white"
                            : "bg-slate-200 text-slate-600"
                      )}
                    >
                      {done ? <Check className="h-3 w-3" /> : sNum}
                    </span>
                    <span className="truncate">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-xl text-brand-navy">
              {step === 1 && t("onboarding.step1Title")}
              {step === 2 && t("onboarding.step2Title")}
              {step === 3 && t("onboarding.step3Title")}
              {step === 4 && t("onboarding.step4Title")}
              {step === 5 && t("onboarding.step5Title")}
            </CardTitle>
            <CardDescription>
              {step === 1 && t("onboarding.step1Desc")}
              {step === 2 && t("onboarding.step2Desc")}
              {step === 3 && t("onboarding.step3Desc")}
              {step === 4 && t("onboarding.step4Desc")}
              {step === 5 && t("onboarding.step5Desc")}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {/* STEP 1: PERSONAL INFORMATION */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ob-name">{t("onboarding.fullNameLabel")}</Label>
                    <Input
                      id="ob-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t("onboarding.fullNamePlaceholder")}
                    />
                    {stepErrors.full_name && (
                      <p className="text-xs text-red-600">{stepErrors.full_name}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="ob-dob">{t("onboarding.dobLabel")}</Label>
                    <Input
                      id="ob-dob"
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="ob-edu">{t("onboarding.educationLabel")}</Label>
                    <select
                      id="ob-edu"
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                      className="flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-sm text-brand-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {educationOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="ob-occ">{t("onboarding.occupationLabel")}</Label>
                    <Input
                      id="ob-occ"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder={t("onboarding.occupationPlaceholder")}
                    />
                    {stepErrors.occupation && (
                      <p className="text-xs text-red-600">{stepErrors.occupation}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ob-loc">{t("onboarding.locationLabel")}</Label>
                  <Input
                    id="ob-loc"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={t("onboarding.locationPlaceholder")}
                  />
                  {stepErrors.location && (
                    <p className="text-xs text-red-600">{stepErrors.location}</p>
                  )}
                </div>
              </div>
            )}

            {/* STEP 2: EXPERIENCE */}
            {step === 2 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {EXPERIENCE_KEYS.map((key) => {
                  const selected = experienceLevel === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setExperienceLevel(key)}
                      className={cn(
                        "rounded-xl border p-4 text-left transition",
                        selected
                          ? "border-brand-teal bg-brand-teal/10 ring-2 ring-brand-teal/25"
                          : "border-border bg-white hover:border-brand-navy/40"
                      )}
                    >
                      <p className="text-sm font-bold text-brand-navy">
                        {t(`onboarding.experienceOptions.${key}.label`)}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                        {t(`onboarding.experienceOptions.${key}.desc`)}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}

            {/* STEP 3: INTERESTS */}
            {step === 3 && (
              <div className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {INTEREST_KEYS.map((key) => {
                    const selected = interests.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleInterest(key)}
                        className={cn(
                          "flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm font-semibold transition",
                          selected
                            ? "border-brand-teal bg-brand-teal/10 text-brand-navy"
                            : "border-border bg-white text-brand-ink hover:border-brand-navy/40"
                        )}
                      >
                        <span>{t(`onboarding.interestOptions.${key}`)}</span>
                        {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-teal" />}
                      </button>
                    );
                  })}
                </div>
                {stepErrors.interests && (
                  <p className="text-xs font-medium text-red-600">{stepErrors.interests}</p>
                )}
              </div>
            )}

            {/* STEP 4: GOALS */}
            {step === 4 && (
              <div className="space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {GOAL_KEYS.map((key) => {
                    const selected = careerGoal === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setCareerGoal(key);
                          setStepErrors({});
                        }}
                        className={cn(
                          "flex items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm font-semibold transition",
                          selected
                            ? "border-primary bg-primary/10 text-brand-navy ring-2 ring-primary/20"
                            : "border-border bg-white text-brand-ink hover:border-brand-navy/40"
                        )}
                      >
                        <span>{t(`onboarding.goalOptions.${key}`)}</span>
                        {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />}
                      </button>
                    );
                  })}
                </div>
                {stepErrors.careerGoal && (
                  <p className="text-xs font-medium text-red-600">{stepErrors.careerGoal}</p>
                )}
              </div>
            )}

            {/* STEP 5: LEARNING PREFERENCES */}
            {step === 5 && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label>{t("onboarding.hoursLabel")}</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {HOURS_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setWeeklyHours(key)}
                        className={cn(
                          "rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold transition",
                          weeklyHours === key
                            ? "border-brand-navy bg-brand-navy text-white"
                            : "border-border bg-white text-brand-ink hover:border-brand-navy/40"
                        )}
                      >
                        {t(`onboarding.hoursOptions.${key}`)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>{t("onboarding.languageLabel")}</Label>
                  <div className="flex gap-3">
                    {(["id", "en"] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setPreferredLanguage(lang)}
                        className={cn(
                          "rounded-lg border px-4 py-2 text-xs font-semibold transition",
                          preferredLanguage === lang
                            ? "border-brand-teal bg-brand-teal text-white"
                            : "border-border bg-white text-brand-ink"
                        )}
                      >
                        {lang === "id" ? "Bahasa Indonesia (ID)" : "English (EN)"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>{t("onboarding.styleLabel")}</Label>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {LEARNING_STYLE_KEYS.map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setLearningStyle(key)}
                        className={cn(
                          "rounded-lg border px-3.5 py-2.5 text-left text-xs font-semibold transition",
                          learningStyle === key
                            ? "border-brand-teal bg-brand-teal/10 text-brand-navy"
                            : "border-border bg-white text-brand-ink hover:border-brand-navy/40"
                        )}
                      >
                        {t(`onboarding.styleOptions.${key}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between border-t border-border pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                disabled={step === 1 || completeOnboarding.isPending}
              >
                <ArrowLeft className="h-4 w-4" />
                {t("actions.back")}
              </Button>

              {step < TOTAL_STEPS ? (
                <Button type="button" variant="navy" onClick={handleNext}>
                  {t("actions.next")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="teal"
                  onClick={() => void handleFinish()}
                  disabled={completeOnboarding.isPending}
                >
                  {completeOnboarding.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {completeOnboarding.isPending
                    ? t("onboarding.saving")
                    : t("onboarding.completeButton")}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
