import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Award,
  Briefcase,
  Compass,
  FolderKanban,
  GraduationCap,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";
import { ProgressCard } from "@/components/dashboard/ProgressCard";
import { NotificationPanel } from "@/components/dashboard/NotificationPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboard } from "@/hooks/useDashboard";
import { useMarkAllNotificationsRead } from "@/hooks/useNotifications";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";

export default function DashboardPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { profile, email } = useAuth();
  const { data, isLoading, isError, refetch } = useDashboard();
  const markRead = useMarkAllNotificationsRead();

  if (isLoading) return <LoadingSpinner />;
  if (isError || !data) {
    return (
      <div className="container py-12">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );
  }

  const displayName = profile?.full_name || email || "Member";

  return (
    <div>
      <PageHeader
        eyebrow={t("nav.dashboard")}
        title={t("dashboard.welcome", { name: displayName })}
        description={t("dashboard.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="teal" size="sm" asChild>
              <Link to="/dashboard/roadmap">
                <Compass className="h-4 w-4" />
                {t("nav.roadmap")}
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/dashboard/assessment">{t("nav.assessment")}</Link>
            </Button>
          </div>
        }
      />

      <div className="container space-y-6 py-8">
        {/* Top 4 Real KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <ProgressCard
            label={t("dashboard.profileCompletion")}
            percentage={data.profileCompletion}
            icon={<UserCheck className="h-4 w-4" />}
            footer={
              <Link to="/dashboard/profile" className="font-semibold text-primary hover:underline">
                {t("nav.profile")} →
              </Link>
            }
          />

          <ProgressCard
            label={t("dashboard.roadmapProgress")}
            percentage={data.roadmapProgress}
            icon={<Compass className="h-4 w-4" />}
            footer={
              <Link to="/dashboard/roadmap" className="font-semibold text-primary hover:underline">
                {data.roadmap ? t("nav.roadmap") : t("dashboard.createRoadmapCta")} →
              </Link>
            }
          />

          <ProgressCard
            label={t("dashboard.portfolioCompletion")}
            percentage={data.portfolioCompletion}
            icon={<Briefcase className="h-4 w-4" />}
            footer={
              <Link to="/dashboard/portfolio" className="font-semibold text-primary hover:underline">
                {t("empty.buildPortfolio")} →
              </Link>
            }
          />

          <StatCard
            label={t("dashboard.certificatesCount")}
            value={data.certificatesCount}
            subtitle={t("nav.learning")}
            icon={<Award className="h-4 w-4" />}
          />
        </div>

        {/* Row 2: Assessment Summary + Career Recommendations + Notifications */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-brand-teal" />
                {t("dashboard.assessmentSummaryTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.latestAssessment ? (
                <>
                  <p className="text-sm leading-relaxed text-brand-ink">
                    {language === "id"
                      ? data.latestAssessment.result_summary_id
                      : data.latestAssessment.result_summary_en}
                  </p>
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/dashboard/assessment/result/${data.latestAssessment.attempt_id}`}>
                      {t("assessment.viewResultButton")}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-brand-muted">{t("dashboard.noAssessmentYet")}</p>
                  <Button variant="navy" size="sm" asChild>
                    <Link to="/dashboard/assessment">{t("empty.completeAssessment")}</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Compass className="h-4 w-4 text-primary" />
                {t("dashboard.careerRecTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.careerPaths.length > 0 ? (
                <div className="space-y-2">
                  {data.careerPaths.slice(0, 3).map((path) => (
                    <div
                      key={path.id}
                      className="rounded-lg border border-border bg-brand-surface p-3 text-xs"
                    >
                      <p className="font-bold text-brand-navy">
                        {language === "id" ? path.title_id : path.title_en}
                      </p>
                      <p className="mt-0.5 text-brand-muted">
                        {language === "id" ? path.description_id : path.description_en}
                      </p>
                    </div>
                  ))}
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/dashboard/roadmap">
                      {t("dashboard.createRoadmapCta")}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-brand-muted">{t("empty.noDataDesc")}</p>
              )}
            </CardContent>
          </Card>

          <NotificationPanel
            notifications={data.notifications}
            onMarkAllRead={() => void markRead.mutateAsync()}
          />
        </div>

        {/* Row 3: Courses + Active Projects + Certificates & Career Preview */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap className="h-4 w-4 text-brand-purple" />
                {t("dashboard.currentCoursesTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.enrollments.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-brand-muted">{t("dashboard.noCoursesYet")}</p>
                  <Button variant="navy" size="sm" asChild>
                    <Link to="/dashboard/learning">{t("empty.startCourse")}</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {data.enrollments.slice(0, 3).map((enr) => (
                    <Link
                      key={enr.id}
                      to={`/dashboard/courses/${enr.course_id}`}
                      className="block rounded-lg border border-border p-3 hover:border-brand-teal"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-brand-ink">
                          {language === "id" ? enr.course_title_id : enr.course_title_en}
                        </span>
                        <span className="font-semibold text-brand-teal">
                          {Math.round(enr.progress_percentage)}%
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-brand-teal"
                          style={{ width: `${Math.round(enr.progress_percentage)}%` }}
                        />
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FolderKanban className="h-4 w-4 text-brand-navy" />
                {t("dashboard.activeProjectsTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.submissions.length === 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-brand-muted">{t("dashboard.noProjectsYet")}</p>
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/dashboard/projects">{t("empty.chooseProject")}</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.submissions.slice(0, 3).map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between rounded-lg border border-border p-3 text-xs"
                    >
                      <span className="font-bold text-brand-ink">
                        {language === "id" ? sub.project_title_id : sub.project_title_en}
                      </span>
                      <Badge variant={sub.status === "approved" ? "teal" : "warning"}>
                        {sub.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="h-4 w-4 text-amber-500" />
                {t("dashboard.certificatesTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.certificates.length === 0 ? (
                <p className="text-xs text-brand-muted">{t("dashboard.noCertificatesYet")}</p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {data.certificates.slice(0, 3).map((cert) => (
                    <li
                      key={cert.id}
                      className="rounded-lg border border-amber-200 bg-amber-50/50 p-2.5"
                    >
                      <p className="font-bold text-brand-navy">
                        {language === "id" ? cert.course_title_id : cert.course_title_en}
                      </p>
                      <p className="text-[11px] text-brand-muted">{cert.certificate_number}</p>
                    </li>
                  ))}
                </ul>
              )}

              <div className="rounded-lg border border-border bg-brand-surface p-3.5">
                <p className="text-xs font-bold text-brand-navy">
                  {t("dashboard.careerPreviewTitle")}
                </p>
                <p className="mt-1 text-xs text-brand-muted">{t("dashboard.careerPreviewDesc")}</p>
                <Button variant="navy" size="sm" className="mt-3 w-full" asChild>
                  <Link to="/dashboard/career">{t("dashboard.openCareerCenter")}</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
