import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { AlertCircle, Building2, CheckCircle2, Loader2, MailCheck, User, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService, mapAuthErrorKey } from "@/services/auth.service";
import { botGuardService } from "@/services/bot-guard.service";
import { profileService } from "@/services/profile.service";
import {
  HumanVerification,
  type HumanVerificationState,
} from "@/components/auth/HumanVerification";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";

interface RegisterValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export default function RegisterPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const { userId, isLoading, refreshAuth } = useAuth();

  const [accountType, setAccountType] = useState<"user" | "company">("user");
  const [serverError, setServerError] = useState("");
  const [verifyResetSignal, setVerifyResetSignal] = useState(0);
  const [humanState, setHumanState] = useState<HumanVerificationState>({
    verified: false,
    blocked: false,
    blockReason: null,
    honeypotValue: "",
    mountedAt: Date.now(),
  });
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    if (!isLoading && userId && !verificationEmail) {
      navigate(accountType === "company" ? "/company/register" : "/onboarding", { replace: true });
    }
  }, [userId, isLoading, verificationEmail, navigate, accountType]);

  const schema = useMemo(
    () =>
      z
        .object({
          fullName: z.string().trim().min(2, t("validation.nameMin")),
          email: z.string().trim().email(t("validation.invalidEmail")),
          password: z.string().min(8, t("validation.passwordMin")),
          confirmPassword: z.string().min(8, t("validation.passwordMin")),
        })
        .refine((vals) => vals.password === vals.confirmPassword, {
          path: ["confirmPassword"],
          message: t("validation.passwordMismatch"),
        }),
    [t]
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: RegisterValues) {
    setServerError("");

    if (humanState.blocked || humanState.honeypotValue.trim().length > 0) {
      await botGuardService.reportBotBlock("register", "honeypot_or_blocked_submit", values.email);
      setServerError(humanState.blockReason || t("auth.botProtection.blockedBotDetected"));
      return;
    }

    if (Date.now() - humanState.mountedAt < 1200) {
      await botGuardService.reportBotBlock("register", "inhuman_fast_submit", values.email);
      setServerError(t("auth.botProtection.blockedFastSubmit"));
      return;
    }

    if (!humanState.verified) {
      setServerError(t("auth.botProtection.verificationRequired"));
      return;
    }

    const guard = await botGuardService.checkAllowed("register", values.email);
    if (!guard.allowed) {
      setServerError(t("auth.botProtection.blockedRateLimit"));
      return;
    }

    try {
      const result = await authService.signUp(
        values.email,
        values.password,
        values.fullName,
        language,
        humanState.captchaToken,
      );

      // Handle email verification required (session is null until verified)
      if (!result.session) {
        setVerificationEmail(values.email);
        return;
      }

      // Auto-confirmed session: safely ensure profile exists before redirecting
      if (result.user) {
        await profileService.ensureProfile(result.user.id, values.fullName, language);
      }
      await refreshAuth();
      navigate(accountType === "company" ? "/company/register" : "/onboarding", { replace: true });
    } catch (err) {
      setVerifyResetSignal((n) => n + 1);
      setServerError(t(mapAuthErrorKey(err)));
    }
  }

  async function handleResend() {
    if (!verificationEmail) return;
    setResending(true);
    setResendSuccess(false);
    setServerError("");
    try {
      await authService.resendVerificationEmail(verificationEmail);
      setResendSuccess(true);
    } catch (err) {
      setServerError(t(mapAuthErrorKey(err)));
    } finally {
      setResending(false);
    }
  }

  if (verificationEmail) {
    return (
      <Card className="shadow-card">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-teal/10 text-brand-teal">
            <MailCheck className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl text-brand-navy">{t("auth.verifyEmailTitle")}</CardTitle>
          <CardDescription className="pt-1 leading-relaxed">
            {t("auth.verifyEmailDesc", { email: verificationEmail })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {serverError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {serverError}
            </div>
          )}
          {resendSuccess && (
            <div className="flex items-center gap-2 rounded-lg border border-brand-teal/30 bg-brand-teal/10 p-3 text-xs text-brand-navy">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-teal" />
              <span>{t("auth.resendSuccess")}</span>
            </div>
          )}
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => void handleResend()}
            disabled={resending}
          >
            {resending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t("auth.resendButton")}
          </Button>
          <Button variant="navy" className="w-full" asChild>
            <Link to="/login">{t("auth.backToLogin")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl text-brand-navy">{t("auth.registerTitle")}</CardTitle>
        <CardDescription>{t("auth.registerSubtitle")}</CardDescription>
      </CardHeader>
      <CardContent>
        {serverError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl border border-border bg-brand-surface p-1">
          <button
            type="button"
            onClick={() => setAccountType("user")}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              accountType === "user"
                ? "bg-brand-navy text-white shadow-sm"
                : "text-brand-muted hover:text-brand-ink"
            }`}
          >
            <User className="h-3.5 w-3.5" />
            {t("auth.accountTypeUser")}
          </button>
          <button
            type="button"
            onClick={() => setAccountType("company")}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
              accountType === "company"
                ? "bg-brand-teal text-white shadow-sm"
                : "text-brand-muted hover:text-brand-ink"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            {t("auth.accountTypeCompany")}
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="reg-name">{t("auth.fullNameLabel")}</Label>
            <Input
              id="reg-name"
              autoComplete="name"
              placeholder={t("auth.fullNamePlaceholder")}
              {...register("fullName")}
            />
            {errors.fullName && <p className="text-xs text-red-600">{errors.fullName.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">{t("auth.emailLabel")}</Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
              {...register("email")}
            />
            {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">{t("auth.passwordLabel")}</Label>
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              placeholder={t("auth.passwordPlaceholder")}
              {...register("password")}
            />
            {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-confirm">{t("auth.confirmPasswordLabel")}</Label>
            <Input
              id="reg-confirm"
              type="password"
              autoComplete="new-password"
              placeholder={t("auth.confirmPasswordPlaceholder")}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
            )}
          </div>

          <HumanVerification
            action="register"
            resetSignal={verifyResetSignal}
            onChange={setHumanState}
          />

          <Button
            type="submit"
            variant="teal"
            className="w-full"
            disabled={isSubmitting || humanState.blocked}
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {isSubmitting ? t("auth.registering") : t("auth.registerButton")}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-brand-muted">
          {t("auth.haveAccount")}{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            {t("nav.login")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
