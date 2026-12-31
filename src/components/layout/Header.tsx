import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Bell,
  Building2,
  ChevronDown,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications, useMarkAllNotificationsRead } from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";

interface HeaderProps {
  variant?: "public" | "dashboard";
  onOpenMobileSidebar?: () => void;
}

export function Header({ variant = "public", onOpenMobileSidebar }: HeaderProps) {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const { userId, email, profile, isAdmin, isCompany, signOut } = useAuth();
  const homeRoute = isAdmin ? "/admin" : isCompany ? "/company" : "/dashboard";
  const settingsRoute = isAdmin
    ? "/admin/settings"
    : isCompany
      ? "/company/settings"
      : "/dashboard/settings";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const { data: notifications = [] } = useNotifications(variant === "dashboard");
  const markAllRead = useMarkAllNotificationsRead();
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const publicLinks = [
    { to: "/", label: t("nav.home") },
    { to: "/about", label: t("nav.about") },
    { to: "/features", label: t("nav.features") },
    { to: userId && !isAdmin && !isCompany ? "/dashboard/learning" : "/#learning", label: t("nav.learning") },
    { to: userId && !isAdmin && !isCompany ? "/dashboard/career" : "/#career", label: t("nav.career") },
    { to: "/pricing", label: t("nav.pricing") },
  ];

  const displayName = profile?.full_name || email?.split("@")[0] || "Member";

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/95 backdrop-blur">
      <div className="container flex h-14 items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {variant === "dashboard" && onOpenMobileSidebar && (
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-brand-ink hover:bg-muted lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          {variant === "dashboard" ? (
            <>
              {/* Compact icon-only logo on small phones (< 480px) to prevent header crowding */}
              <div className="sm:hidden">
                <Logo to={homeRoute} compact />
              </div>
              <div className="hidden sm:block md:hidden">
                <Logo to={homeRoute} />
              </div>
            </>
          ) : (
            <Logo to="/" />
          )}
          {variant === "dashboard" && (
            <span className="hidden truncate text-xs font-semibold uppercase tracking-wider text-brand-muted md:inline-block">
              {t("brand.tagline")}
            </span>
          )}
        </div>

        {variant === "public" && (
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {publicLinks.map((item) => {
              const isHash = item.to.startsWith("/#");
              const isActive = !isHash && pathname === item.to;
              const cls = cn(
                "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 font-semibold text-primary"
                  : "text-brand-muted hover:bg-muted hover:text-brand-ink",
              );
              return isHash ? (
                <a key={item.to} href={item.to} className={cls}>
                  {item.label}
                </a>
              ) : (
                <Link key={item.to} to={item.to} className={cls}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <ThemeToggle />

          {/* Notification Indicator (Authenticated Dashboard / Logged-in) */}
          {userId && variant === "dashboard" && (
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-label={t("nav.notifications")}
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                className="relative flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-border bg-white text-brand-ink transition hover:bg-muted"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-teal px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-white p-3 shadow-card">
                  <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-brand-navy">
                      {t("dashboard.notificationsTitle")}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllRead.mutateAsync()}
                        className="text-[11px] font-semibold text-primary hover:underline"
                      >
                        {t("dashboard.markAllRead")}
                      </button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="py-4 text-center text-xs text-brand-muted">
                      {t("dashboard.noNotifications")}
                    </p>
                  ) : (
                    <ul className="max-h-64 space-y-2 overflow-y-auto">
                      {notifications.slice(0, 5).map((n) => (
                        <li
                          key={n.id}
                          className={cn(
                            "rounded-lg border p-2.5 text-xs",
                            n.is_read
                              ? "border-border bg-white text-brand-muted"
                              : "border-brand-teal/30 bg-teal-50/50 text-brand-ink",
                          )}
                        >
                          <p className="font-semibold text-brand-navy">
                            {i18n.language === "id" ? n.title_id : n.title_en}
                          </p>
                          <p className="mt-0.5 text-[11px] leading-snug">
                            {i18n.language === "id" ? n.message_id : n.message_en}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* User Profile Menu (Authenticated) or Public Auth CTAs */}
          {userId ? (
            variant === "dashboard" ? (
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  aria-label={t("nav.accountMenu")}
                  onClick={() => {
                    setProfileMenuOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border bg-white px-2 py-1 text-left transition hover:bg-muted sm:gap-2 sm:py-1.5"
                >
                  <ProfileAvatar src={profile?.avatar_url} name={displayName} size="sm" />
                  <span className="hidden max-w-[120px] truncate text-xs font-semibold text-brand-ink sm:inline">
                    {displayName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-brand-muted" />
                </button>

                {profileMenuOpen && (
                  <div className="absolute right-0 mt-2 w-[min(14.5rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-white p-1.5 shadow-card">
                    <div className="flex items-center gap-2.5 border-b border-border px-3 py-2.5">
                      <ProfileAvatar src={profile?.avatar_url} name={displayName} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-brand-ink">{displayName}</p>
                        {email && <p className="truncate text-[11px] text-brand-muted">{email}</p>}
                      </div>
                    </div>
                    <div className="py-1">
                      {isAdmin ? (
                        <Link
                          to="/admin"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-brand-purple hover:bg-brand-purple/10"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {t("nav.admin")}
                        </Link>
                      ) : isCompany ? (
                        <Link
                          to="/company/profile"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-brand-teal hover:bg-brand-teal/10"
                        >
                          <Building2 className="h-3.5 w-3.5" />
                          {t("nav.companyProfile")}
                        </Link>
                      ) : (
                        <Link
                          to="/dashboard/profile"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-brand-ink hover:bg-muted"
                        >
                          <User className="h-3.5 w-3.5 text-brand-muted" />
                          {t("nav.profile")}
                        </Link>
                      )}
                      <Link
                        to={settingsRoute}
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-brand-ink hover:bg-muted"
                      >
                        <Settings className="h-3.5 w-3.5 text-brand-muted" />
                        {t("nav.settings")}
                      </Link>
                    </div>
                    <div className="border-t border-border pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          void signOut();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        {t("nav.logout")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button variant="navy" size="sm" asChild>
                  <Link to={homeRoute}>
                    {isAdmin
                      ? t("nav.admin")
                      : isCompany
                        ? t("nav.companyPortal")
                        : t("nav.dashboard")}
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => void signOut()}>
                  {t("nav.logout")}
                </Button>
              </div>
            )
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">{t("nav.login")}</Link>
              </Button>
              <Button variant="teal" size="sm" asChild>
                <Link to="/register">{t("nav.getStarted")}</Link>
              </Button>
            </div>
          )}

          {variant === "public" && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="rounded-lg p-2 text-brand-ink hover:bg-muted lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>

      {variant === "public" && mobileMenuOpen && (
        <div className="border-t border-border bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1">
            {publicLinks.map((item) =>
              item.to.startsWith("/#") ? (
                <a
                  key={item.to}
                  href={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-brand-ink hover:bg-muted"
                >
                  {item.label}
                </a>
              ) : (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-brand-ink hover:bg-muted"
                >
                  {item.label}
                </Link>
              ),
            )}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
            {userId ? (
              <Button variant="navy" asChild>
                <Link to={homeRoute} onClick={() => setMobileMenuOpen(false)}>
                  {isAdmin
                    ? t("nav.admin")
                    : isCompany
                      ? t("nav.companyPortal")
                      : t("nav.dashboard")}
                </Link>
              </Button>
            ) : (
              <>
                <Button variant="outline" asChild>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    {t("nav.login")}
                  </Link>
                </Button>
                <Button variant="teal" asChild>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    {t("nav.getStarted")}
                  </Link>
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
