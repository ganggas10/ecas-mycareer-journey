import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  Briefcase,
  ClipboardCheck,
  Coins,
  Compass,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  UserCircle,
  Users,
  Wallet,
} from "lucide-react";
import { Logo } from "@/components/common/Logo";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const { isAdmin } = useAuth();

  const items = [
    { to: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
    { to: "/dashboard/profile", label: t("nav.profile"), icon: UserCircle },
    { to: "/dashboard/assessment", label: t("nav.assessment"), icon: Sparkles },
    { to: "/dashboard/roadmap", label: t("nav.roadmap"), icon: Compass },
    { to: "/dashboard/learning", label: t("nav.learning"), icon: GraduationCap },
    { to: "/dashboard/projects", label: t("nav.projects"), icon: FolderKanban },
    { to: "/dashboard/portfolio", label: t("nav.portfolio"), icon: User },
    { to: "/dashboard/xp-center", label: t("nav.xpCenter"), icon: Trophy },
    { to: "/dashboard/rewards", label: t("nav.myRewards"), icon: Coins },
    { to: "/dashboard/career", label: t("nav.career"), icon: Briefcase },
    { to: "/dashboard/community", label: t("nav.community"), icon: Users },
    { to: "/dashboard/settings", label: t("nav.settings"), icon: Settings },
  ];

  const adminItems = [
    { to: "/admin", label: t("nav.adminOverview"), icon: ShieldCheck, match: pathname === "/admin" },
    { to: "/admin/users", label: t("nav.adminUsers"), icon: Users, match: pathname === "/admin/users" },
    { to: "/admin/courses", label: t("nav.adminCourses"), icon: GraduationCap, match: pathname === "/admin/courses" },
    { to: "/admin/assessments", label: t("nav.adminAssessments"), icon: Sparkles, match: pathname === "/admin/assessments" },
    {
      to: "/admin/projects?tab=projects",
      label: t("nav.adminProjects"),
      icon: FolderKanban,
      match: pathname === "/admin/projects" && search.includes("tab=projects"),
    },
    {
      to: "/admin/projects?tab=reviews",
      label: t("nav.adminSubmissions"),
      icon: ClipboardCheck,
      match: pathname === "/admin/projects" && !search.includes("tab=projects"),
    },
    {
      to: "/admin/rewards",
      label: t("nav.adminRewards"),
      icon: Coins,
      match: pathname === "/admin/rewards",
    },
    {
      to: "/admin/rewards/withdrawals",
      label: t("nav.adminWithdrawals"),
      icon: Wallet,
      match: pathname === "/admin/rewards/withdrawals",
    },
    {
      to: "/admin/rewards/settings",
      label: t("nav.adminRewardSettings"),
      icon: Settings,
      match: pathname === "/admin/rewards/settings",
    },
    {
      to: "/admin/rewards/reports",
      label: t("nav.adminRewardReports"),
      icon: BarChart3,
      match: pathname === "/admin/rewards/reports",
    },
    {
      to: "/admin/courses#content",
      label: t("nav.adminContent"),
      icon: FileText,
      match: false,
    },
    {
      to: "/admin#analytics",
      label: t("nav.adminAnalytics"),
      icon: BarChart3,
      match: false,
    },
  ];

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-white">
      {/* Sidebar Brand Logo */}
      <div className="flex h-16 items-center border-b border-border px-4">
        <Logo to="/dashboard" />
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3.5" aria-label="Dashboard navigation">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-navy text-white shadow-soft"
                  : "text-brand-muted hover:bg-muted hover:text-brand-ink",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {isAdmin && (
          <div className="mt-4 border-t border-border pt-4">
            <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-purple">
              {t("nav.admin")}
            </p>
            {adminItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    item.match
                      ? "bg-brand-purple text-white shadow-soft"
                      : "text-brand-muted hover:bg-brand-purple/10 hover:text-brand-purple",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </nav>
    </aside>
  );
}
