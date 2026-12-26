import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Compass, FolderKanban, GraduationCap, LayoutDashboard, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileNavigation() {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  const links = [
    { to: "/dashboard", label: t("nav.dashboard"), icon: LayoutDashboard },
    { to: "/dashboard/assessment", label: t("nav.assessment"), icon: Sparkles },
    { to: "/dashboard/roadmap", label: t("nav.roadmap"), icon: Compass },
    { to: "/dashboard/learning", label: t("nav.learning"), icon: GraduationCap },
    { to: "/dashboard/projects", label: t("nav.projects"), icon: FolderKanban },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-border bg-white px-2 py-1.5 lg:hidden"
    >
      {links.map((item) => {
        const Icon = item.icon;
        const active =
          item.to === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-semibold",
              active ? "text-primary" : "text-brand-muted"
            )}
          >
            <Icon className="h-4 w-4" />
            <span className="max-w-[64px] truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
