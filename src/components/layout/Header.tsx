import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { LanguageSwitcher } from "@/components/common/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface HeaderProps {
  variant?: "public" | "dashboard";
  onOpenMobileSidebar?: () => void;
}

export function Header({ variant = "public", onOpenMobileSidebar }: HeaderProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { userId, isAdmin, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const publicLinks = [
    { to: "/", label: t("nav.home") },
    { to: "/about", label: t("nav.about") },
    { to: "/features", label: t("nav.features") },
    { to: "/pricing", label: t("nav.pricing") },
    { to: "/contact", label: t("nav.contact") },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {variant === "dashboard" && onOpenMobileSidebar && (
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-brand-ink hover:bg-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Logo to={variant === "dashboard" ? "/dashboard" : "/"} />
        </div>

        {variant === "public" && (
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
            {publicLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  pathname === item.to
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-brand-muted hover:bg-muted hover:text-brand-ink"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2.5">
          <LanguageSwitcher />

          <div className="hidden items-center gap-2 sm:flex">
            {userId ? (
              <>
                <Button variant="navy" size="sm" asChild>
                  <Link to="/dashboard">{t("nav.dashboard")}</Link>
                </Button>
                {isAdmin && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/admin">{t("nav.admin")}</Link>
                  </Button>
                )}
                <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                  {t("nav.logout")}
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link to="/login">{t("nav.login")}</Link>
                </Button>
                <Button variant="default" size="sm" asChild>
                  <Link to="/register">{t("nav.register")}</Link>
                </Button>
              </>
            )}
          </div>

          {variant === "public" && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="rounded-lg p-2 text-brand-ink hover:bg-muted md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {variant === "public" && mobileMenuOpen && (
        <div className="border-t border-border bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1">
            {publicLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-brand-ink hover:bg-muted"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
            <Button variant="outline" asChild>
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                {t("nav.login")}
              </Link>
            </Button>
            <Button variant="default" asChild>
              <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                {t("nav.register")}
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
