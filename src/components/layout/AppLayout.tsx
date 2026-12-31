import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Header } from "@/components/layout/Header";
import { Logo } from "@/components/common/Logo";

export function AppLayout() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-[100dvh] w-full max-w-full flex-col bg-background">
      <Header variant="public" />
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-brand-navy text-slate-200">
        <div className="container py-12">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <Logo inverted />
              <p className="mt-3 text-xs leading-relaxed text-slate-300">{t("brand.vision")}</p>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                {t("footer.platformHeading")}
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link to="/features" className="hover:text-teal-300">{t("nav.features")}</Link></li>
                <li><Link to="/pricing" className="hover:text-teal-300">{t("nav.pricing")}</Link></li>
                <li><Link to="/dashboard/assessment" className="hover:text-teal-300">{t("nav.assessment")}</Link></li>
                <li><Link to="/dashboard/learning" className="hover:text-teal-300">{t("nav.learning")}</Link></li>
                <li><Link to="/verify" className="hover:text-teal-300">{t("certificates.publicVerifyEyebrow")}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                {t("footer.companyHeading")}
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link to="/about" className="hover:text-teal-300">{t("nav.about")}</Link></li>
                <li><Link to="/contact" className="hover:text-teal-300">{t("nav.contact")}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                {t("footer.accountHeading")}
              </h4>
              <ul className="mt-3 space-y-2 text-sm">
                <li><Link to="/login" className="hover:text-teal-300">{t("nav.login")}</Link></li>
                <li><Link to="/register" className="hover:text-teal-300">{t("nav.register")}</Link></li>
                <li><Link to="/dashboard" className="hover:text-teal-300">{t("nav.dashboard")}</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} {t("brand.name")}. {t("footer.copyright")}
            </p>
            <p className="max-w-xl sm:text-right">{t("footer.disclaimer")}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
