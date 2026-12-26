import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authService, mapAuthErrorKey } from "@/services/auth.service";

interface ForgotValues {
  email: string;
}

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [serverError, setServerError] = useState("");

  const schema = useMemo(
    () =>
      z.object({
        email: z.string().trim().email(t("validation.invalidEmail")),
      }),
    [t]
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({ resolver: zodResolver(schema) });

  async function onSubmit(values: ForgotValues) {
    setServerError("");
    try {
      await authService.resetPasswordForEmail(values.email);
      setSentTo(values.email);
    } catch (err) {
      setServerError(t(mapAuthErrorKey(err)));
    }
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
          <KeyRound className="h-5 w-5" />
        </div>
        <CardTitle className="text-2xl text-brand-navy">{t("auth.forgotTitle")}</CardTitle>
        <CardDescription>{t("auth.forgotSubtitle")}</CardDescription>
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

        {sentTo ? (
          <div className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-lg border border-brand-teal/30 bg-brand-teal/10 p-4 text-xs text-brand-navy">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
              <div>
                <p className="font-bold">{t("auth.resetSentTitle")}</p>
                <p className="mt-1 leading-relaxed">
                  {t("auth.resetSentDesc", { email: sentTo })}
                </p>
              </div>
            </div>
            <Button variant="navy" className="w-full" asChild>
              <Link to="/login">{t("auth.backToLogin")}</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">{t("auth.emailLabel")}</Label>
              <Input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder={t("auth.emailPlaceholder")}
                {...register("email")}
              />
              {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
            </div>

            <Button type="submit" variant="navy" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {isSubmitting ? t("auth.sendingReset") : t("auth.sendResetButton")}
            </Button>

            <div className="pt-2 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted hover:text-brand-navy"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t("auth.backToLogin")}
              </Link>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
