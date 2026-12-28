import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Coins,
  FolderKanban,
  Globe,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { useAdminOverview } from "@/hooks/useAdmin";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AdminDashboardPage() {
  const { t, i18n } = useTranslation();
  const { data, isLoading, error, refetch } = useAdminOverview();

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }
  if (!data) return <ErrorState message={t("status.errorGeneric")} />;

  const { stats, auditLogs } = data;
  const isId = i18n.language === "id";

  const quickLinks = [
    { to: "/admin/users", label: t("nav.adminUsers"), icon: Users, count: stats.totalUsers },
    { to: "/admin/courses", label: t("nav.adminCourses"), icon: GraduationCap, count: stats.totalCourses },
    {
      to: "/admin/assessments",
      label: t("nav.adminAssessments"),
      icon: Sparkles,
      count: stats.publishedAssessments,
    },
    {
      to: "/admin/projects",
      label: t("nav.adminProjects"),
      icon: FolderKanban,
      count: stats.pendingSubmissions,
    },
    {
      to: "/admin/rewards",
      label: t("nav.adminRewards"),
      icon: Coins,
      count: "XP & IDR",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.overviewTitle")}
        description={t("admin.overviewSubtitle")}
      />

      {/* Platform Analytics Grid (100% live DB counts) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t("admin.stats.totalUsers")}
          value={stats.totalUsers}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label={t("admin.stats.onboardedUsers")}
          value={stats.onboardedUsers}
          icon={<UserCheck className="h-5 w-5" />}
        />
        <StatCard
          label={t("admin.stats.totalCourses")}
          value={`${stats.publishedCourses}/${stats.totalCourses}`}
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          label={t("admin.stats.totalEnrollments")}
          value={stats.totalEnrollments}
          icon={<GraduationCap className="h-5 w-5" />}
        />
        <StatCard
          label={t("admin.stats.totalAssessments")}
          value={stats.publishedAssessments}
          icon={<Sparkles className="h-5 w-5" />}
        />
        <StatCard
          label={t("admin.stats.completedAttempts")}
          value={stats.completedAttempts}
          icon={<ClipboardCheck className="h-5 w-5" />}
        />
        <StatCard
          label={t("admin.stats.pendingSubmissions")}
          value={stats.pendingSubmissions}
          icon={<FolderKanban className="h-5 w-5" />}
        />
        <StatCard
          label={t("admin.stats.publicPortfolios")}
          value={stats.publicPortfolios}
          icon={<Globe className="h-5 w-5" />}
        />
      </div>

      {/* Quick Navigation */}
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.quickNavTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Button
                key={item.to}
                asChild
                variant="outline"
                className="h-auto justify-between p-4 text-left"
              >
                <Link to={item.to}>
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-purple/10 text-brand-purple">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-brand-ink">{item.label}</p>
                      <p className="text-xs text-brand-muted">{item.count}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-brand-muted" />
                </Link>
              </Button>
            );
          })}
        </CardContent>
      </Card>

      {/* Audit Log Trail */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand-purple" />
          <CardTitle>{t("admin.auditLogTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {auditLogs.length === 0 ? (
            <p className="text-sm text-brand-muted">{t("admin.noAuditLogs")}</p>
          ) : (
            <div className="space-y-2.5">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-slate-50/70 px-4 py-3 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="purple">{log.action}</Badge>
                    <span className="font-mono text-brand-ink">{log.target_table}</span>
                    {log.target_id && (
                      <span className="font-mono text-brand-muted">
                        #{log.target_id.slice(0, 8)}
                      </span>
                    )}
                  </div>
                  <span className="text-brand-muted">
                    {new Date(log.created_at).toLocaleString(isId ? "id-ID" : "en-US")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
