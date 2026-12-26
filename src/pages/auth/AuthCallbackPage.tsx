import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { authService } from "@/services/auth.service";
import { profileService } from "@/services/profile.service";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";

export default function AuthCallbackPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const { refreshAuth } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function completeCallback() {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const errorDesc = params.get("error_description");
        if (errorDesc) {
          throw new Error(errorDesc);
        }

        if (code) {
          await authService.exchangeCodeForSession(code);
        }

        const session = await authService.getSession();
        if (!session?.user) {
          throw new Error("No active session returned after callback.");
        }

        const metaName =
          typeof session.user.user_metadata?.full_name === "string"
            ? session.user.user_metadata.full_name
            : "";

        const profile = await profileService.ensureProfile(session.user.id, metaName, language);
        await refreshAuth();

        if (!active) return;
        if (!profile.onboarding_completed) {
          navigate("/onboarding", { replace: true });
        } else {
          navigate("/dashboard", { replace: true });
        }
      } catch {
        if (active) {
          setErrorMessage(t("auth.callbackErrorDesc"));
        }
      }
    }

    void completeCallback();
    return () => {
      active = false;
    };
  }, [language, navigate, refreshAuth, t]);

  if (errorMessage) {
    return (
      <Card className="shadow-card">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <CardTitle className="text-xl text-brand-navy">{t("auth.callbackErrorTitle")}</CardTitle>
          <CardDescription>{errorMessage}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Button variant="navy" asChild>
            <Link to="/login">{t("auth.backToLogin")}</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/register">{t("nav.register")}</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-card">
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <CardTitle className="text-xl text-brand-navy">{t("auth.callbackTitle")}</CardTitle>
        <CardDescription>{t("auth.callbackSubtitle")}</CardDescription>
      </CardHeader>
    </Card>
  );
}
