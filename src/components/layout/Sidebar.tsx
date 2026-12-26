import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Briefcase,
  Compass,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

interface SidebarProps {
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { isAdmin } = useAuth();

  const items = [
    { to: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
    { to: "/dashboard/assessment", label: t("nav.assessment"), icon: Sparkles },
    { to: "/dashboard/roadmap", label: t("nav.roadmap"), icon: Compass },
    { to: "/dashboard/learning", label: t("nav.learning"), icon: GraduationCap },
    { to: "/dashboard/projects", label: t("nav.projects"), icon: FolderKanban },
    { to: "/dashboard/portfolio", label: t("nav.portfolio"), icon: User },
    { to: "/dashboard/career", label: t("nav.career"), icon: Briefcase },
    { to: "/dashboard/community", label: t("nav.community"), icon: Users },
    { to: "/dashboard/profile", label: t("nav.profile"), icon: User },
    { to: "/dashboard/settings", label: t("nav.settings"), icon: Settings },
  ];

  const adminItems = [
    { to: "/admin", label: t("nav.admin"), icon: ShieldCheck },
    { to: "/admin/users", label: t("nav.adminUsers"), icon: Users },
    { to: "/admin/courses", label: t("nav.adminCourses"), icon: GraduationCap },
    { to: "/admin/assessments", label: t("nav.adminAssessments"), icon: Sparkles },
    { to: "/admin/projects", label: t("nav.adminProjects"), icon: FolderKanban },
  ];

  return (
    <aside className="flex h-full w-64 flex-col border-r border-border bg-white p-4">
      <nav className="flex-1 space-y-1" aria-label="Dashboard navigation">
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
                  ? "bg-brand-navy text-white"
                  : "text-brand-muted hover:bg-muted hover:text-brand-ink"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {isAdmin && (
          <div className="pt-4">
            <p className="px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-brand-purple">
              {t("nav.admin")}
            </p>
            {adminItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-purple text-white"
                      : "text-brand-muted hover:bg-brand-purple/10 hover:text-brand-purple"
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
