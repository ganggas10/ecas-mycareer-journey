import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Briefcase,
  Building2,
  Coins,
  GraduationCap,
  LayoutDashboard,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

export function MobileNavigation() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { isAdmin, isCompany } = useAuth();

  const links = isAdmin
    ? [
        { to: "/admin", label: t("nav.adminOverview"), icon: ShieldCheck, exact: true },
        { to: "/admin/users", label: t("nav.adminUsers"), icon: Users, exact: false },
        { to: "/admin/companies", label: t("nav.adminCompanies"), icon: Building2, exact: false },
        { to: "/admin/jobs", label: t("nav.adminJobs"), icon: Briefcase, exact: false },
        { to: "/admin/settings", label: t("nav.settings"), icon: Settings, exact: false },
      ]
    : isCompany
      ? [
          { to: "/company", label: t("nav.companyOverview"), icon: Building2, exact: true },
          { to: "/company/jobs", label: t("nav.companyJobs"), icon: Briefcase, exact: false },
          { to: "/company/applicants", label: t("nav.companyApplicants"), icon: Users, exact: false },
          { to: "/company/talents", label: t("nav.companyTalents"), icon: Search, exact: false },
          { to: "/company/profile", label: t("nav.companyProfile"), icon: UserCircle, exact: false },
        ]
      : [
          { to: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard, exact: true },
          { to: "/dashboard/assessment", label: t("nav.assessment"), icon: Sparkles, exact: false },
          { to: "/dashboard/learning", label: t("nav.learning"), icon: GraduationCap, exact: false },
          { to: "/dashboard/rewards", label: t("nav.myRewards"), icon: Coins, exact: false },
          { to: "/dashboard/profile", label: t("nav.profile"), icon: UserCircle, exact: false },
        ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-border bg-white/95 px-1 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
    >
      {links.map((item) => {
        const Icon = item.icon;
        const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[10px] font-semibold transition-colors",
              active ? "text-primary" : "text-brand-muted hover:text-brand-ink",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="w-full truncate text-center leading-tight">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
