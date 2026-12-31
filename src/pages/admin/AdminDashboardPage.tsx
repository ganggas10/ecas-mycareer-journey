import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  Coins,
  Compass,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  Send,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAdminOverview } from "@/hooks/useAdmin";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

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

  const { stats, analytics, auditLogs } = data;
  const isId = i18n.language === "id";
  const locale = isId ? "id-ID" : "en-US";

  const quickLinks = [
    { to: "/admin/users", label: t("nav.adminUsers"), icon: Users, count: stats.totalUsers },
    {
      to: "/admin/companies",
      label: t("nav.adminCompanies"),
      icon: Building2,
      count: `${analytics.verifiedCompanies}/${stats.totalCompanies}`,
    },
    {
      to: "/admin/jobs",
      label: t("nav.adminJobs"),
      icon: Briefcase,
      count: `${analytics.activeJobs} ${isId ? "aktif" : "live"}`,
    },
    {
      to: "/admin/career-roadmap",
      label: t("nav.adminCareerRoadmap"),
      icon: Compass,
      count: isId ? "Rekomendasi & Roadmap" : "Rules & Roadmaps",
    },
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
      to: "/admin/community-content",
      label: t("nav.adminCommunityContent"),
      icon: FileText,
      count: isId ? "Komunitas, Mentor & Artikel" : "Community & Articles",
    },
    {
      to: "/admin/rewards",
      label: t("nav.adminRewards"),
      icon: Coins,
      count: `${analytics.pendingWithdrawals} ${isId ? "pencairan" : "payouts"}`,
    },
    {
      to: "/admin/seasonal-effects",
      label: t("nav.adminSeasonalEffects"),
      icon: Snowflake,
      count: isId ? "Natal & Tahun Baru" : "Christmas & New Year",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.overviewTitle")}
        description={t("admin.overviewSubtitle")}
      />

      <div className="container space-y-6 pb-8">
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
            label={t("admin.stats.verifiedCompanies")}
            value={`${analytics.verifiedCompanies}/${stats.totalCompanies}`}
            icon={<Building2 className="h-5 w-5" />}
          />
          <StatCard
            label={t("admin.stats.activeJobs")}
            value={analytics.activeJobs}
            icon={<Briefcase className="h-5 w-5" />}
          />
          <StatCard
            label={t("admin.stats.totalApplications")}
            value={analytics.totalApplications}
            icon={<Send className="h-5 w-5" />}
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
            label={t("admin.stats.completedAttempts")}
            value={stats.completedAttempts}
            icon={<ClipboardCheck className="h-5 w-5" />}
          />
          <StatCard
            label={t("admin.stats.pendingSubmissions")}
            value={`${stats.pendingSubmissions} / ${analytics.totalProjects}`}
            icon={<FolderKanban className="h-5 w-5" />}
          />
          <StatCard
            label={t("admin.stats.publicPortfolios")}
            value={stats.publicPortfolios}
            icon={<Globe className="h-5 w-5" />}
          />
          <StatCard
            label={t("admin.stats.xpEconomy")}
            value={`${analytics.totalXpEarned.toLocaleString(locale)} / ${analytics.totalXpRedeemed.toLocaleString(locale)}`}
            icon={<Trophy className="h-5 w-5" />}
          />
          <StatCard
            label={t("admin.stats.walletAndPayouts")}
            value={formatCurrency(analytics.totalPaidWithdrawals, "IDR", locale)}
            icon={<Wallet className="h-5 w-5" />}
          />
        </div>

        {/* Live 6-Month Growth & Platform Activity Chart */}
        {analytics.growthSeries.length > 0 && (
          <Card id="analytics">
            <CardHeader>
              <CardTitle className="text-base">{t("admin.growthChartTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.growthSeries}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis allowDecimals={false} fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar
                      dataKey="users"
                      name={isId ? "Pengguna Baru" : "New Users"}
                      fill="#14B8A6"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="enrollments"
                      name={isId ? "Pendaftaran Kursus" : "Enrollments"}
                      fill="#3B82F6"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="applications"
                      name={isId ? "Lamaran Kerja" : "Job Applications"}
                      fill="#8B5CF6"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Navigation */}
        <Card>
          <CardHeader>
            <CardTitle>{t("admin.quickNavTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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

        {/* Recent Admin Audit Logs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-brand-purple" />
              {t("admin.auditLogTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <p className="text-sm text-brand-muted">{t("admin.noAuditLogs")}</p>
            ) : (
              <div className="divide-y divide-border">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{log.action}</Badge>
                      <span className="font-mono text-brand-muted">{log.target_table}</span>
                    </div>
                    <span className="text-brand-muted">
                      {new Date(log.created_at).toLocaleString(locale)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
