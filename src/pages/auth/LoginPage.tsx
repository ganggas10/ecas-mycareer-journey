import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { AlertCircle, Loader2, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService, mapAuthErrorKey } from "@/services/auth.service";
import { botGuardService } from "@/services/bot-guard.service";
import {
  HumanVerification,
  type HumanVerificationState,
} from "@/components/auth/HumanVerification";
import { useAuth } from "@/hooks/useAuth";

interface LoginValues {
  email: string;
  password: string;
}

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { userId, profile, isAdmin, isCompany, isLoading, refreshAuth } = useAuth();
  const [serverError, setServerError] = useState("");
  const [verifyResetSignal, setVerifyResetSignal] = useState(0);
  const [humanState, setHumanState] = useState<HumanVerificationState>({
    verified: false,
    blocked: false,
    blockReason: null,
    honeypotValue: "",
    mountedAt: Date.now(),
  });

  const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  useEffect(() => {
    if (!isLoading && userId) {
      if (isAdmin) {
        navigate(fromPath?.startsWith("/admin") ? fromPath : "/admin", { replace: true });
      } else if (isCompany) {
        navigate(fromPath?.startsWith("/company") ? fromPath : "/company", { replace: true });
      } else if (!profile || !profile.onboarding_completed) {
        navigate("/onboarding", { replace: true });
      } else {
        const safeUserTarget =
          fromPath && !fromPath.startsWith("/admin") && !fromPath.startsWith("/company")
            ? fromPath
            : "/dashboard";
        navigate(safeUserTarget, { replace: true });
      }
    }
  }, [userId, profile, isAdmin, isCompany, isLoading, navigate, fromPath]);

  const schema = useMemo(
    () =>
      z.object({
        email: z.string().trim().email(t("validation.invalidEmail")),
        password: z.string().min(1, t("validation.required")),
      }),
    [t]
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: LoginValues) {
    setServerError("");

    if (humanState.blocked || humanState.honeypotValue.trim().length > 0) {
      await botGuardService.reportBotBlock("login", "honeypot_or_blocked_submit", values.email);
      setServerError(humanState.blockReason || t("auth.botProtection.blockedBotDetected"));
      return;
    }

    if (Date.now() - humanState.mountedAt < 1200) {
      await botGuardService.reportBotBlock("login", "inhuman_fast_submit", values.email);
      setServerError(t("auth.botProtection.blockedFastSubmit"));
      return;
    }

    if (!humanState.verified) {
      setServerError(t("auth.botProtection.verificationRequired"));
      return;
    }

    const guard = await botGuardService.checkAllowed("login", values.email);
    if (!guard.allowed) {
      setServerError(t("auth.botProtection.blockedRateLimit"));
      return;
    }

    try {
      await authService.signIn(values.email, values.password, humanState.captchaToken);
      await refreshAuth();
    } catch (err) {
      setVerifyResetSignal((n) => n + 1);
      setServerError(t(mapAuthErrorKey(err)));
    }
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="text-center">
        <CardTitle className="text-2xl text-brand-navy">{t("auth.loginTitle")}</CardTitle>
        <CardDescription>{t("auth.loginSubtitle")}</CardDescription>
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

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="login-email">{t("auth.emailLabel")}</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
              {...register("email")}
            />
            {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">{t("auth.passwordLabel")}</Label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-primary hover:underline"
              >
                {t("auth.forgotLink")}
              </Link>
            </div>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder={t("auth.passwordPlaceholder")}
              {...register("password")}
            />
            {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
          </div>

          <HumanVerification
            action="login"
            resetSignal={verifyResetSignal}
            onChange={setHumanState}
          />

          <Button
            type="submit"
            variant="navy"
            className="w-full"
            disabled={isSubmitting || humanState.blocked}
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            {isSubmitting ? t("auth.loggingIn") : t("auth.loginButton")}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-brand-muted">
          {t("auth.noAccount")}{" "}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            {t("nav.register")}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
