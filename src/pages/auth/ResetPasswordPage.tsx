import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle2, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { authService, mapAuthErrorKey } from "@/services/auth.service";

interface ResetValues {
  password: string;
  confirmPassword: string;
}

export default function ResetPasswordPage() {
  const { t } = useTranslation();
  const [hasSession, setHasSession] = useState(false);
  const [checking, setChecking] = useState(true);
  const [updated, setUpdated] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    async function initRecovery() {
      if (!supabase) {
        setChecking(false);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      if (code) {
        try {
          await authService.exchangeCodeForSession(code);
        } catch {
          // Handled below by session check
        }
      }
      const session = await authService.getSession().catch(() => null);
      setHasSession(Boolean(session));
      setChecking(false);
    }

    void initRecovery();

    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) {
        setHasSession(true);
        setChecking(false);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const schema = useMemo(
    () =>
      z
        .object({
          password: z.string().min(8, t("validation.passwordMin")),
          confirmPassword: z.string().min(8, t("validation.passwordMin")),
        })
        .refine((v) => v.password === v.confirmPassword, {
          path: ["confirmPassword"],
          message: t("validation.passwordMismatch"),
        }),
    [t]
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: ResetValues) {
    setServerError("");
    try {
      await authService.updatePassword(values.password);
      await authService.signOut();
      setUpdated(true);
    } catch (err) {
      setServerError(t(mapAuthErrorKey(err)));
    }
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
          <Lock className="h-5 w-5" />
        </div>
        <CardTitle className="text-2xl text-brand-navy">{t("auth.resetTitle")}</CardTitle>
        <CardDescription>{t("auth.resetSubtitle")}</CardDescription>
      </CardHeader>
      <CardContent>
        {serverError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        {checking ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : updated ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-lg border border-brand-teal/30 bg-brand-teal/10 p-4 text-xs text-brand-navy">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
              <div>
                <p className="font-bold">{t("auth.resetSuccessTitle")}</p>
                <p className="mt-1">{t("auth.resetSuccessDesc")}</p>
              </div>
            </div>
            <Button variant="navy" className="w-full" asChild>
              <Link to="/login">{t("auth.backToLogin")}</Link>
            </Button>
          </div>
        ) : !hasSession ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              {t("auth.resetSessionMissing")}
            </div>
            <Button variant="outline" className="w-full" asChild>
              <Link to="/forgot-password">{t("auth.forgotTitle")}</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="reset-pw">{t("auth.newPasswordLabel")}</Label>
              <Input
                id="reset-pw"
                type="password"
                autoComplete="new-password"
                placeholder={t("auth.passwordPlaceholder")}
                {...register("password")}
              />
              {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reset-confirm">{t("auth.confirmPasswordLabel")}</Label>
              <Input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                placeholder={t("auth.confirmPasswordPlaceholder")}
                {...register("confirmPassword")}
              />
              {errors.confirmPassword && (
                <p className="text-xs text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" variant="teal" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? t("auth.updatingPassword") : t("auth.updatePasswordButton")}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
