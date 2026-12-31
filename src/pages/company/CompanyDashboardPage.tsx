import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FolderKanban,
  Send,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useAuth } from "@/hooks/useAuth";
import { useCompanyOverview } from "@/hooks/useCompany";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function CompanyDashboardPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useCompanyOverview(userId ?? undefined);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <div className="container py-10">
        <ErrorState
          message={error instanceof Error ? error.message : t("status.errorGeneric")}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  if (!data?.company) {
    return (
      <div className="container py-12">
        <Card className="mx-auto max-w-xl text-center">
          <CardHeader>
            <Building2 className="mx-auto h-10 w-10 text-brand-teal" />
            <CardTitle className="mt-2">{t("company.noCompanyTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-brand-muted">{t("company.noCompanyDesc")}</p>
            <Button variant="teal" asChild>
              <Link to="/company/register">{t("company.registerSubmit")}</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { company, stats, pipelineChart, recentApplicants } = data;

  const statusStyles: Record<
    typeof company.verification_status,
    { badge: "teal" | "warning" | "destructive" | "outline"; box: string; icon: typeof ShieldCheck }
  > = {
    verified: {
      badge: "teal",
      box: "border-teal-200 bg-teal-50/70 text-teal-900",
      icon: CheckCircle2,
    },
    pending: {
      badge: "warning",
      box: "border-amber-200 bg-amber-50/70 text-amber-900",
      icon: Clock,
    },
    needs_revision: {
      badge: "warning",
      box: "border-amber-300 bg-amber-50/80 text-amber-900",
      icon: AlertTriangle,
    },
    rejected: {
      badge: "destructive",
      box: "border-red-200 bg-red-50/70 text-red-900",
      icon: AlertTriangle,
    },
    suspended: {
      badge: "destructive",
      box: "border-red-200 bg-red-50/70 text-red-900",
      icon: AlertTriangle,
    },
  };

  const st = statusStyles[company.verification_status];
  const StatusIcon = st.icon;

  const chartData = pipelineChart.map((d) => ({
    label: t(`careerCenter.appStatus.${d.stage}`),
    count: d.count,
  }));

  const quickLinks = [
    { to: "/company/jobs", label: t("nav.companyJobs"), icon: Briefcase, count: `${stats.liveJobs}/${stats.totalJobs}` },
    { to: "/company/applicants", label: t("nav.companyApplicants"), icon: Users, count: stats.totalApplicants },
    { to: "/company/interviews", label: t("nav.companyInterviews"), icon: Calendar, count: stats.interviewStage },
    { to: "/company/talents", label: t("nav.companyTalents"), icon: Send, count: stats.invitationsSent },
    { to: "/company/projects", label: t("nav.companyProjects"), icon: FolderKanban, count: stats.proposedProjects },
  ];

  return (
    <div>
      <PageHeader
        eyebrow={t("company.eyebrow")}
        title={company.name}
        description={company.tagline || t("company.dashboardSubtitle")}
        actions={
          <div className="flex items-center gap-2">
            <Badge variant={st.badge}>{t(`company.verificationStatus.${company.verification_status}`)}</Badge>
            <Button variant="outline" size="sm" asChild>
              <Link to="/company/profile">{t("nav.companyProfile")}</Link>
            </Button>
          </div>
        }
      />

      <div className="container space-y-6 py-8">
        {/* Verification Status Banner */}
        <div className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${st.box}`}>
          <StatusIcon className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">
              {t(`company.verificationBannerTitle.${company.verification_status}`)}
            </p>
            <p className="text-xs opacity-90">
              {t(`company.verificationBannerDesc.${company.verification_status}`)}
            </p>
            {company.verification_notes && (
              <p className="pt-1 text-xs font-medium">
                {t("company.adminNotesLabel")}: {company.verification_notes}
              </p>
            )}
          </div>
        </div>

        {/* Full Recruitment KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={t("company.stats.liveJobs")}
            value={`${stats.liveJobs}/${stats.totalJobs}`}
            icon={<Briefcase className="h-5 w-5" />}
          />
          <StatCard
            label={t("company.stats.pendingJobs")}
            value={stats.pendingJobs}
            icon={<Clock className="h-5 w-5" />}
          />
          <StatCard
            label={t("company.stats.totalApplicants")}
            value={stats.totalApplicants}
            icon={<Users className="h-5 w-5" />}
          />
          <StatCard
            label={t("company.stats.newApplicants")}
            value={stats.newApplicants}
            icon={<Send className="h-5 w-5" />}
          />
          <StatCard
            label={t("company.stats.inReviewAndShortlisted")}
            value={`${stats.inReviewStage} / ${stats.shortlistedStage}`}
            icon={<ShieldCheck className="h-5 w-5" />}
          />
          <StatCard
            label={t("company.stats.interviewStage")}
            value={stats.interviewStage}
            icon={<Calendar className="h-5 w-5" />}
          />
          <StatCard
            label={t("company.stats.hiredStage")}
            value={stats.hiredStage}
            icon={<UserCheck className="h-5 w-5" />}
          />
          <StatCard
            label={t("company.stats.rejectedStage")}
            value={stats.rejectedStage}
            icon={<XCircle className="h-5 w-5" />}
          />
        </div>

        {/* Recruitment Funnel Chart (100% live DB) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("company.recruitmentChartTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="label" fontSize={12} />
                  <YAxis allowDecimals={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#14B8A6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Quick Navigation */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("company.quickNavTitle")}</CardTitle>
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
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-teal/10 text-brand-teal">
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

        {/* Recent Applicants */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">{t("company.recentApplicantsTitle")}</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/company/applicants">{t("actions.viewAll")}</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentApplicants.length === 0 ? (
              <p className="text-sm text-brand-muted">{t("company.noApplicantsYet")}</p>
            ) : (
              <div className="divide-y divide-border">
                {recentApplicants.map((app) => (
                  <div key={app.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-semibold text-brand-ink">{app.applicant_name}</p>
                      <p className="text-xs text-brand-muted">
                        {app.job_title}
                        {app.applicant_location ? ` · ${app.applicant_location}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{t(`careerCenter.appStatus.${app.status}`)}</Badge>
                      <Button variant="outline" size="sm" asChild>
                        <Link to="/company/applicants">{t("company.reviewApplicant")}</Link>
                      </Button>
                    </div>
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
