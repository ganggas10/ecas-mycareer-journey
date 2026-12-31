import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Award,
  Briefcase,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  FolderKanban,
  Globe,
  Lock,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { DashboardSkeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { StatCard } from "@/components/dashboard/StatCard";
import { ProgressCard } from "@/components/dashboard/ProgressCard";
import { NotificationPanel } from "@/components/dashboard/NotificationPanel";
import { LearningProgressChart } from "@/components/dashboard/LearningProgressChart";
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

  if (isLoading) return <DashboardSkeleton />;
  if (isError || !data) {
    return (
      <div className="container py-12">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );
  }

  const displayName = profile?.full_name || email || "Member";

  // Dynamically compute recommended actions from real Supabase user progress
  const recommendedActions: Array<{ title: string; to: string; cta: string }> = [];
  if (!data.latestAssessment) {
    recommendedActions.push({
      title: t("dashboard.noAssessmentYet"),
      to: "/dashboard/assessment",
      cta: t("empty.completeAssessment"),
    });
  }
  if (!data.roadmap) {
    recommendedActions.push({
      title: t("dashboard.noRoadmapYet"),
      to: "/dashboard/roadmap",
      cta: t("dashboard.createRoadmapCta"),
    });
  }
  if (data.enrollments.length === 0) {
    recommendedActions.push({
      title: t("dashboard.noCoursesYet"),
      to: "/dashboard/learning",
      cta: t("empty.startCourse"),
    });
  }
  if (data.submissions.length === 0) {
    recommendedActions.push({
      title: t("dashboard.noProjectsYet"),
      to: "/dashboard/projects",
      cta: t("empty.chooseProject"),
    });
  }
  if (!data.portfolioIsPublic) {
    recommendedActions.push({
      title: t("dashboard.portfolioCompletion"),
      to: "/dashboard/portfolio",
      cta: t("empty.buildPortfolio"),
    });
  }

  const chartItems = data.enrollments.map((e) => ({
    id: e.id,
    title: language === "id" ? e.course_title_id : e.course_title_en,
    progress: e.progress_percentage,
  }));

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
        {/* User Profile Quick Card with Synchronized Avatar */}
        <Card>
          <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <ProfileAvatar
                src={profile?.avatar_url}
                name={displayName}
                size="lg"
                ring
              />
              <div>
                <p className="text-base font-bold text-brand-ink">{displayName}</p>
                <p className="text-xs text-brand-muted">
                  {[profile?.occupation, profile?.location].filter(Boolean).join(" · ") ||
                    email ||
                    t("nav.profile")}
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/dashboard/profile">
                {profile?.avatar_url
                  ? t("profilePhoto.changePhoto")
                  : t("profilePhoto.uploadPhoto")}
              </Link>
            </Button>
          </CardContent>
        </Card>

        {/* Top 4 Personalized Progress KPI Cards */}
        <div className="grid grid-cols-1 gap-3.5 min-[380px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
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

        {/* Row 2: Learning Progress Chart (Recharts) + Recommended Actions */}
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <LearningProgressChart items={chartItems} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles className="h-4 w-4 text-brand-teal" />
                {t("dashboard.recommendedActionsTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recommendedActions.length === 0 ? (
                <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-xs text-teal-900">
                  {t("dashboard.allCaughtUp")}
                </div>
              ) : (
                recommendedActions.slice(0, 3).map((act) => (
                  <div
                    key={act.to}
                    className="rounded-xl border border-border bg-brand-surface p-3.5"
                  >
                    <p className="text-xs text-brand-muted">{act.title}</p>
                    <Link
                      to={act.to}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                    >
                      {act.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Row 3: Live 8-Level Roadmap Timeline */}
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Compass className="h-4 w-4 text-brand-navy" />
              {t("dashboard.roadmapTimelineTitle")}
            </CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link to="/dashboard/roadmap">
                {data.roadmap ? t("nav.roadmap") : t("dashboard.createRoadmapCta")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {!data.roadmap || data.roadmap.milestones.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-brand-surface px-4 py-8 text-center">
                <p className="max-w-md text-xs text-brand-muted">{t("dashboard.noRoadmapYet")}</p>
                <Button variant="navy" size="sm" asChild className="mt-3">
                  <Link to="/dashboard/roadmap">{t("dashboard.createRoadmapCta")}</Link>
                </Button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {data.roadmap.milestones.map((m) => {
                  const isDone = m.status === "completed";
                  const isActive = m.status === "in_progress";
                  return (
                    <div
                      key={m.id}
                      className={
                        isDone
                          ? "rounded-xl border border-teal-200 bg-teal-50/50 p-3.5"
                          : isActive
                            ? "rounded-xl border border-primary/40 bg-blue-50/40 p-3.5"
                            : "rounded-xl border border-border bg-brand-surface p-3.5"
                      }
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant={isDone ? "teal" : isActive ? "default" : "outline"}>
                          L{m.level}
                        </Badge>
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                        ) : isActive ? (
                          <Clock className="h-4 w-4 text-primary" />
                        ) : (
                          <Circle className="h-4 w-4 text-slate-300" />
                        )}
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs font-bold text-brand-ink">
                        {language === "id" ? m.title_id : m.title_en}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Row 4: Project Activity + Portfolio Status + Notifications */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <FolderKanban className="h-4 w-4 text-brand-navy" />
                {t("dashboard.activeProjectsTitle")}
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/dashboard/projects">{t("actions.viewAll")}</Link>
              </Button>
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
                  {data.submissions.slice(0, 4).map((sub) => (
                    <Link
                      key={sub.id}
                      to={`/dashboard/projects/${sub.project_id}`}
                      className="flex items-center justify-between rounded-lg border border-border p-3 text-xs transition hover:border-brand-teal"
                    >
                      <span className="truncate pr-2 font-bold text-brand-ink">
                        {language === "id" ? sub.project_title_id : sub.project_title_en}
                      </span>
                      <Badge variant={sub.status === "approved" ? "teal" : "warning"}>
                        {t(`projects.status.${sub.status}`, { defaultValue: sub.status })}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Briefcase className="h-4 w-4 text-brand-purple" />
                {t("dashboard.portfolioStatusTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-xl border border-border bg-brand-surface p-3.5">
                <span className="text-xs font-semibold text-brand-ink">
                  {data.portfolioSlug ? `/portfolio/${data.portfolioSlug}` : t("empty.buildPortfolio")}
                </span>
                <Badge variant={data.portfolioIsPublic ? "teal" : "warning"}>
                  {data.portfolioIsPublic ? (
                    <>
                      <Globe className="h-3 w-3" />
                      {t("dashboard.portfolioLivePublic")}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" />
                      {t("dashboard.portfolioDraftPrivate")}
                    </>
                  )}
                </Badge>
              </div>

              {data.latestAssessment && (
                <div className="rounded-xl border border-border p-3.5 text-xs">
                  <p className="font-bold text-brand-navy">
                    {t("dashboard.assessmentSummaryTitle")}
                  </p>
                  <p className="mt-1 line-clamp-2 text-brand-muted">
                    {language === "id"
                      ? data.latestAssessment.result_summary_id
                      : data.latestAssessment.result_summary_en}
                  </p>
                  <Link
                    to={`/dashboard/assessment/result/${data.latestAssessment.attempt_id}`}
                    className="mt-1.5 inline-block font-semibold text-primary hover:underline"
                  >
                    {t("assessment.viewResultButton")} →
                  </Link>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button variant="navy" size="sm" asChild className="flex-1">
                  <Link to="/dashboard/portfolio">{t("nav.portfolio")}</Link>
                </Button>
                <Button variant="outline" size="sm" asChild className="flex-1">
                  <Link to="/dashboard/career">{t("nav.career")}</Link>
                </Button>
              </div>
            </CardContent>
          </Card>

          <NotificationPanel
            notifications={data.notifications}
            onMarkAllRead={() => void markRead.mutateAsync()}
          />
        </div>
      </div>
    </div>
  );
}
