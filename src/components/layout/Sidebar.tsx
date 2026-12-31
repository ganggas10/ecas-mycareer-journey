import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  Briefcase,
  Building2,
  Calendar,
  ClipboardCheck,
  Coins,
  Compass,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Snowflake,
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
import { useUnreadChatCount } from "@/hooks/useChat";

interface SidebarProps {
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onNavigate?: () => void;
}

export function Sidebar({ collapsed = false, onToggleCollapse, onNavigate }: SidebarProps) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const { userId, isAdmin, isCompany } = useAuth();
  const unreadChatCount = useUnreadChatCount(userId ?? undefined);

  const userItems = [
    {
      to: "/dashboard",
      label: t("nav.dashboard"),
      icon: LayoutDashboard,
      match: pathname === "/dashboard",
    },
    {
      to: "/dashboard/profile",
      label: t("nav.profile"),
      icon: UserCircle,
      match: pathname.startsWith("/dashboard/profile"),
    },
    {
      to: "/dashboard/assessment",
      label: t("nav.assessment"),
      icon: Sparkles,
      match: pathname.startsWith("/dashboard/assessment"),
    },
    {
      to: "/dashboard/roadmap",
      label: t("nav.roadmap"),
      icon: Compass,
      match: pathname.startsWith("/dashboard/roadmap"),
    },
    {
      to: "/dashboard/learning",
      label: t("nav.learning"),
      icon: GraduationCap,
      match:
        pathname.startsWith("/dashboard/learning") ||
        pathname.startsWith("/dashboard/courses") ||
        pathname.startsWith("/dashboard/lessons"),
    },
    {
      to: "/dashboard/projects",
      label: t("nav.projects"),
      icon: FolderKanban,
      match: pathname.startsWith("/dashboard/projects"),
    },
    {
      to: "/dashboard/portfolio",
      label: t("nav.portfolio"),
      icon: User,
      match: pathname.startsWith("/dashboard/portfolio"),
    },
    {
      to: "/dashboard/cv-builder",
      label: t("nav.cvBuilder"),
      icon: FileText,
      match: pathname.startsWith("/dashboard/cv-builder"),
    },
    {
      to: "/dashboard/calendar",
      label: t("nav.careerCalendar"),
      icon: Calendar,
      match: pathname.startsWith("/dashboard/calendar"),
    },
    {
      to: "/dashboard/xp-center",
      label: t("nav.xpCenter"),
      icon: Trophy,
      match: pathname.startsWith("/dashboard/xp-center"),
    },
    {
      to: "/dashboard/rewards",
      label: t("nav.myRewards"),
      icon: Coins,
      match: pathname.startsWith("/dashboard/rewards"),
    },
    {
      to: "/dashboard/career",
      label: t("nav.career"),
      icon: Briefcase,
      match: pathname.startsWith("/dashboard/career"),
    },
    {
      to: "/dashboard/community",
      label: t("nav.community"),
      icon: Users,
      match: pathname.startsWith("/dashboard/community"),
    },
    {
      to: "/dashboard/messages",
      label: t("nav.messages"),
      icon: MessageSquare,
      match: pathname.startsWith("/dashboard/messages"),
      badge: unreadChatCount,
    },
    {
      to: "/dashboard/settings",
      label: t("nav.settings"),
      icon: Settings,
      match: pathname.startsWith("/dashboard/settings"),
    },
  ];

  const companyItems = [
    {
      to: "/company",
      label: t("nav.companyOverview"),
      icon: Building2,
      match: pathname === "/company",
    },
    {
      to: "/company/profile",
      label: t("nav.companyProfile"),
      icon: UserCircle,
      match: pathname === "/company/profile",
    },
    {
      to: "/company/jobs",
      label: t("nav.companyJobs"),
      icon: Briefcase,
      match: pathname === "/company/jobs",
    },
    {
      to: "/company/applicants",
      label: t("nav.companyApplicants"),
      icon: Users,
      match: pathname === "/company/applicants",
    },
    {
      to: "/company/interviews",
      label: t("nav.companyInterviews"),
      icon: Calendar,
      match: pathname === "/company/interviews",
    },
    {
      to: "/company/calendar",
      label: t("nav.companyCalendar"),
      icon: Calendar,
      match: pathname.startsWith("/company/calendar"),
    },
    {
      to: "/company/talents",
      label: t("nav.companyTalents"),
      icon: Search,
      match: pathname === "/company/talents",
    },
    {
      to: "/company/projects",
      label: t("nav.companyProjects"),
      icon: FolderKanban,
      match: pathname === "/company/projects",
    },
    {
      to: "/company/messages",
      label: t("nav.companyMessages"),
      icon: MessageSquare,
      match: pathname.startsWith("/company/messages"),
      badge: unreadChatCount,
    },
    {
      to: "/company/settings",
      label: t("nav.settings"),
      icon: Settings,
      match: pathname === "/company/settings",
    },
  ];

  const adminItems = [
    {
      to: "/admin",
      label: t("nav.adminOverview"),
      icon: ShieldCheck,
      match: pathname === "/admin",
    },
    {
      to: "/admin/users",
      label: t("nav.adminUsers"),
      icon: Users,
      match: pathname === "/admin/users",
    },
    {
      to: "/admin/companies",
      label: t("nav.adminCompanies"),
      icon: Building2,
      match: pathname === "/admin/companies",
    },
    {
      to: "/admin/jobs",
      label: t("nav.adminJobs"),
      icon: Briefcase,
      match: pathname === "/admin/jobs",
    },
    {
      to: "/admin/career-roadmap",
      label: t("nav.adminCareerRoadmap"),
      icon: Compass,
      match: pathname === "/admin/career-roadmap",
    },
    {
      to: "/admin/community-content",
      label: t("nav.adminCommunityContent"),
      icon: FileText,
      match: pathname === "/admin/community-content",
    },
    {
      to: "/admin/courses",
      label: t("nav.adminCourses"),
      icon: GraduationCap,
      match: pathname === "/admin/courses",
    },
    {
      to: "/admin/assessments",
      label: t("nav.adminAssessments"),
      icon: Sparkles,
      match: pathname === "/admin/assessments",
    },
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
      to: "/admin/seasonal-effects",
      label: t("nav.adminSeasonalEffects"),
      icon: Snowflake,
      match: pathname === "/admin/seasonal-effects",
    },
    {
      to: "/admin/security-support",
      label: t("nav.adminSecuritySupport"),
      icon: ShieldAlert,
      match: pathname.startsWith("/admin/security-support"),
    },
    {
      to: "/admin/messages",
      label: t("nav.adminMessages"),
      icon: MessageSquare,
      match: pathname.startsWith("/admin/messages"),
      badge: unreadChatCount,
    },
    {
      to: "/admin/settings",
      label: t("nav.settings"),
      icon: Settings,
      match: pathname === "/admin/settings",
    },
  ];

  // Strict single-role navigation: each role sees ONLY its own workspace menu
  const homeRoute = isAdmin ? "/admin" : isCompany ? "/company" : "/dashboard";
  const activeItems = isAdmin ? adminItems : isCompany ? companyItems : userItems;
  const activeClass = isAdmin
    ? "bg-brand-purple text-white shadow-soft"
    : isCompany
      ? "bg-brand-teal text-white shadow-soft"
      : "bg-brand-navy text-white shadow-soft";
  const sectionLabel = isAdmin ? t("nav.admin") : isCompany ? t("nav.companyPortal") : null;
  const sectionLabelColor = isAdmin ? "text-brand-purple" : "text-brand-teal";

  return (
    <aside
      className={cn(
        "flex h-full flex-col border-r border-border bg-white transition-[width] duration-200",
        collapsed ? "w-[72px]" : "w-64 max-w-[85vw]",
      )}
    >
      {/* Sidebar Brand Logo + Optional Desktop Collapse Toggle */}
      <div
        className={cn(
          "flex h-14 sm:h-16 items-center border-b border-border",
          collapsed ? "justify-center px-2" : "justify-between px-4",
        )}
      >
        <Logo to={homeRoute} compact={collapsed} />
        {onToggleCollapse && !collapsed && (
          <button
            type="button"
            data-compact-touch
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="hidden h-8 w-8 items-center justify-center rounded-lg text-brand-muted transition hover:bg-muted hover:text-brand-ink lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {onToggleCollapse && collapsed && (
        <div className="hidden justify-center border-b border-border py-2 lg:flex">
          <button
            type="button"
            data-compact-touch
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-brand-muted transition hover:bg-muted hover:text-brand-ink"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      <nav
        className={cn("flex-1 space-y-1 overflow-y-auto", collapsed ? "p-2" : "p-3")}
        aria-label="Dashboard navigation"
      >
        {sectionLabel && !collapsed && (
          <p className={cn("px-3 pb-1.5 text-[11px] font-bold uppercase tracking-wider", sectionLabelColor)}>
            {sectionLabel}
          </p>
        )}

        {activeItems.map((item) => {
          const Icon = item.icon;
          const badgeCount = "badge" in item && typeof item.badge === "number" ? item.badge : 0;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={cn(
                "relative flex min-h-[42px] items-center rounded-lg text-sm font-medium transition-colors",
                collapsed ? "justify-center px-2 py-2.5" : "gap-3 px-3 py-2.5",
                item.match
                  ? activeClass
                  : "text-brand-muted hover:bg-muted hover:text-brand-ink",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
              {badgeCount > 0 && !collapsed && (
                <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-teal px-1.5 text-[10px] font-bold text-white">
                  {badgeCount > 99 ? "99+" : badgeCount}
                </span>
              )}
              {badgeCount > 0 && collapsed && (
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-teal" />
              )}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
