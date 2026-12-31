import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  Info,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CertificateCard } from "@/components/portfolio/CertificateCard";
import {
  DigitalCertificateModal,
  type DigitalCertificateData,
} from "@/components/certificates/DigitalCertificateModal";
import { useAuth } from "@/hooks/useAuth";
import { usePublishedAssessments, useUserAssessmentHistory } from "@/hooks/useAssessment";
import { useLanguage } from "@/hooks/useLanguage";
import { assessmentService } from "@/services/assessment.service";
import { certificateService } from "@/services/certificate.service";
import type { AssessmentCategory } from "@/types/assessment";
import { cn } from "@/lib/utils";

const CATEGORIES: Array<"all" | AssessmentCategory> = [
  "all",
  "personality",
  "interest",
  "talent",
  "basic_skills",
  "digital_literacy",
  "career_aptitude",
  "entrepreneurship",
];

export default function AssessmentListPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { userId, profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get("tab") === "course" ? "course" : "basic";
  const [activeTab, setActiveTab] = useState<"basic" | "course">(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<"all" | AssessmentCategory>("all");
  const [previewCert, setPreviewCert] = useState<DigitalCertificateData | null>(null);

  const { data: assessments = [], isLoading, isError, refetch } = usePublishedAssessments();
  const { data: attempts = [] } = useUserAssessmentHistory();

  const { data: completedCourseIds = [] } = useQuery({
    queryKey: ["completed-course-ids", userId],
    queryFn: () => assessmentService.listCompletedCourseIds(userId!),
    enabled: Boolean(userId),
  });

  const { data: myCertificates = [] } = useQuery({
    queryKey: ["my-certificates", userId],
    queryFn: () => certificateService.listMyCertificates(userId!),
    enabled: Boolean(userId),
  });

  const completedCourseSet = useMemo(() => new Set(completedCourseIds), [completedCourseIds]);

  const basicAssessments = useMemo(
    () => assessments.filter((a) => a.assessment_type !== "course"),
    [assessments],
  );
  const courseAssessments = useMemo(
    () => assessments.filter((a) => a.assessment_type === "course"),
    [assessments],
  );

  const filteredBasic = useMemo(
    () =>
      basicAssessments.filter(
        (a) => selectedCategory === "all" || a.category === selectedCategory,
      ),
    [basicAssessments, selectedCategory],
  );

  const assessmentById = useMemo(
    () => new Map(assessments.map((a) => [a.id, a])),
    [assessments],
  );

  const handleSwitchTab = (next: "basic" | "course") => {
    setActiveTab(next);
    setSearchParams({ tab: next }, { replace: true });
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("assessment.eyebrow")}
        title={t("assessment.listTitle")}
        description={t("assessment.listSubtitle")}
      />

      <div className="container space-y-6 py-8">
        {/* Main 2-Tab Switcher: Asesmen Dasar vs Asesmen Materi & Sertifikat */}
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleSwitchTab("basic")}
            className={cn(
              "flex flex-col items-start gap-1.5 rounded-2xl border-2 p-4 text-left transition-all",
              activeTab === "basic"
                ? "border-brand-navy bg-brand-navy text-white shadow-card"
                : "border-border bg-white text-brand-ink hover:border-brand-navy/40 dark:bg-slate-900",
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold">
                <Sparkles className="h-4 w-4 text-brand-teal" />
                {t("assessment.tabBasicTitle")} ({basicAssessments.length})
              </span>
              <Badge
                variant={activeTab === "basic" ? "teal" : "outline"}
                className="text-[10px]"
              >
                {t("assessment.tabBasicBadge")}
              </Badge>
            </div>
            <p
              className={cn(
                "text-xs leading-relaxed",
                activeTab === "basic" ? "text-slate-200" : "text-brand-muted",
              )}
            >
              {t("assessment.tabBasicDesc")}
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchTab("course")}
            className={cn(
              "flex flex-col items-start gap-1.5 rounded-2xl border-2 p-4 text-left transition-all",
              activeTab === "course"
                ? "border-brand-teal bg-brand-navy text-white shadow-card"
                : "border-border bg-white text-brand-ink hover:border-brand-teal/50 dark:bg-slate-900",
            )}
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-bold">
                <Award className="h-4 w-4 text-teal-300" />
                {t("assessment.tabCourseTitle")} ({courseAssessments.length})
              </span>
              <Badge variant="teal" className="text-[10px]">
                {t("assessment.tabCourseBadge")}
              </Badge>
            </div>
            <p
              className={cn(
                "text-xs leading-relaxed",
                activeTab === "course" ? "text-slate-200" : "text-brand-muted",
              )}
            >
              {t("assessment.tabCourseDesc")}
            </p>
          </button>
        </div>

        {/* TAB 1: ASESMEN DASAR (PEMETAAN PROFIL • TANPA SERTIFIKAT) */}
        {activeTab === "basic" && (
          <div className="space-y-5">
            <div
              role="note"
              className="flex items-start gap-3 rounded-xl border border-brand-blue/25 bg-brand-blue/5 p-4 text-sm text-brand-ink"
            >
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-blue" />
              <div>
                <p className="font-bold text-brand-navy">{t("assessment.basicNoticeTitle")}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
                  {t("assessment.basicNoticeDesc")}
                </p>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                    selectedCategory === cat
                      ? "border-brand-navy bg-brand-navy text-white"
                      : "border-border bg-white text-brand-muted hover:text-brand-ink dark:bg-slate-900",
                  )}
                >
                  {cat === "all"
                    ? t("assessment.allCategories")
                    : t(`assessment.categories.${cat}`)}
                </button>
              ))}
            </div>

            {isLoading ? (
              <LoadingSpinner />
            ) : isError ? (
              <ErrorState onRetry={() => void refetch()} />
            ) : filteredBasic.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="h-6 w-6" />}
                title={t("assessment.emptyListTitle")}
                description={t("assessment.emptyListDesc")}
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {filteredBasic.map((item) => {
                  const title = language === "id" ? item.title_id : item.title_en;
                  const desc = language === "id" ? item.description_id : item.description_en;
                  const matchingAttempts = attempts.filter((a) => a.assessment_id === item.id);
                  const inProgress = matchingAttempts.find((a) => a.status === "in_progress");
                  const latestCompleted = matchingAttempts.find((a) => a.status === "completed");

                  return (
                    <Card
                      key={item.id}
                      className="flex flex-col justify-between transition hover:shadow-card"
                    >
                      <CardHeader>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant="navy">
                            {t(`assessment.categories.${item.category}`, {
                              defaultValue: item.category,
                            })}
                          </Badge>
                          <span className="text-xs font-medium text-brand-muted">
                            {t("assessment.questionsCount", { count: item.question_count ?? 0 })}
                          </span>
                        </div>
                        <p className="pt-1 text-[11px] font-semibold text-brand-muted">
                          {t("assessment.tabBasicBadge")}
                        </p>
                        <CardTitle className="pt-1 text-base">{title}</CardTitle>
                        <CardDescription className="pt-1 leading-relaxed">{desc}</CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-2.5">
                        {latestCompleted && (
                          <div className="flex items-center justify-between rounded-lg bg-brand-teal/10 px-3 py-2 text-xs">
                            <span className="flex items-center gap-1.5 font-semibold text-brand-navy">
                              <CheckCircle2 className="h-3.5 w-3.5 text-brand-teal" />
                              {latestCompleted.total_score}%
                            </span>
                            <Link
                              to={`/dashboard/assessment/result/${latestCompleted.id}`}
                              className="font-semibold text-brand-teal hover:underline"
                            >
                              {t("assessment.viewResultButton")}
                            </Link>
                          </div>
                        )}

                        <Button variant={inProgress ? "teal" : "navy"} className="w-full" asChild>
                          <Link to={`/dashboard/assessment/${item.id}`}>
                            <Sparkles className="h-4 w-4" />
                            {inProgress
                              ? t("assessment.resumeButton")
                              : latestCompleted
                                ? t("assessment.retakeButton")
                                : t("assessment.startButton")}
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ASESMEN MATERI & SERTIFIKAT (WAJIB TONTON MATERI • BERSERTIFIKAT) */}
        {activeTab === "course" && (
          <div className="space-y-6">
            <div
              role="note"
              className="flex items-start gap-3 rounded-xl border border-brand-teal/30 bg-brand-teal/10 p-4 text-sm text-brand-ink"
            >
              <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-brand-teal" />
              <div>
                <p className="font-bold text-brand-navy">{t("assessment.courseNoticeTitle")}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
                  {t("assessment.courseNoticeDesc")}
                </p>
              </div>
            </div>

            {isLoading ? (
              <LoadingSpinner />
            ) : isError ? (
              <ErrorState onRetry={() => void refetch()} />
            ) : courseAssessments.length === 0 ? (
              <EmptyState
                icon={<Award className="h-6 w-6" />}
                title={t("assessment.emptyCourseAssessmentsTitle")}
                description={t("assessment.emptyCourseAssessmentsDesc")}
                action={
                  <Button variant="navy" asChild>
                    <Link to="/dashboard/learning">{t("assessment.nextStepLearning")}</Link>
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {courseAssessments.map((item) => {
                  const title = language === "id" ? item.title_id : item.title_en;
                  const desc = language === "id" ? item.description_id : item.description_en;
                  const linkedCourseName =
                    language === "id" ? item.course_title_id : item.course_title_en;

                  const isCourseDone = Boolean(
                    item.course_id && completedCourseSet.has(item.course_id),
                  );
                  const matchingAttempts = attempts.filter((a) => a.assessment_id === item.id);
                  const inProgress = matchingAttempts.find((a) => a.status === "in_progress");
                  const completedAttempts = matchingAttempts.filter(
                    (a) => a.status === "completed",
                  );
                  const latestCompleted = completedAttempts[0] ?? null;
                  const passedAttempt = completedAttempts.find(
                    (a) => a.is_passed || a.total_score >= item.passing_score,
                  );
                  const earnedCert = myCertificates.find(
                    (c) =>
                      (item.course_id && c.course_id === item.course_id) ||
                      c.assessment_id === item.id,
                  );
                  const isPassed = Boolean(passedAttempt || earnedCert);

                  return (
                    <Card
                      key={item.id}
                      className={cn(
                        "flex flex-col justify-between transition hover:shadow-card",
                        !isCourseDone && "border-dashed opacity-95",
                      )}
                    >
                      <CardHeader className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {isPassed ? (
                            <Badge variant="teal">
                              <Award className="h-3 w-3" />
                              {t("assessment.passedBadge")}
                            </Badge>
                          ) : isCourseDone ? (
                            <Badge variant="purple">
                              <CheckCircle2 className="h-3 w-3" />
                              {t("assessment.unlockedBadge")}
                            </Badge>
                          ) : (
                            <Badge variant="outline">
                              <Lock className="h-3 w-3" />
                              {t("assessment.lockedBadge")}
                            </Badge>
                          )}
                          <span className="text-xs font-semibold text-brand-muted">
                            {t("assessment.passingGradeShort", { score: item.passing_score })}
                          </span>
                        </div>

                        <p className="text-[11px] font-semibold text-brand-teal">
                          {t("assessment.tabCourseBadge")}
                        </p>

                        <CardTitle className="text-base leading-snug">{title}</CardTitle>

                        {linkedCourseName && (
                          <div className="flex items-center gap-1.5 rounded-lg bg-brand-surface px-2.5 py-1.5 text-xs font-medium text-brand-navy">
                            <BookOpen className="h-3.5 w-3.5 shrink-0 text-primary" />
                            <span className="truncate">{linkedCourseName}</span>
                          </div>
                        )}

                        <CardDescription className="line-clamp-3 leading-relaxed">
                          {desc}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-2.5">
                        {latestCompleted && (
                          <div
                            className={cn(
                              "flex items-center justify-between rounded-lg px-3 py-2 text-xs",
                              isPassed
                                ? "bg-brand-teal/10 text-brand-navy"
                                : "bg-amber-50 text-amber-900",
                            )}
                          >
                            <span className="font-semibold">
                              {t("assessment.lastScoreLabel", {
                                score: latestCompleted.total_score,
                              })}
                            </span>
                            <Link
                              to={`/dashboard/assessment/result/${latestCompleted.id}`}
                              className="font-semibold text-brand-teal hover:underline"
                            >
                              {t("assessment.viewResultButton")}
                            </Link>
                          </div>
                        )}

                        {!isCourseDone ? (
                          <div className="space-y-2">
                            <p className="text-[11px] text-amber-700">
                              {t("assessment.watchVideoRequiredHint")}
                            </p>
                            <Button variant="outline" className="w-full" asChild>
                              <Link
                                to={
                                  item.course_id
                                    ? `/dashboard/courses/${item.course_id}`
                                    : "/dashboard/learning"
                                }
                              >
                                <Lock className="h-3.5 w-3.5" />
                                {t("assessment.watchMaterialFirstButton")}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                          </div>
                        ) : earnedCert ? (
                          <div className="flex flex-col gap-2">
                            <Button
                              type="button"
                              variant="teal"
                              className="w-full"
                              onClick={() =>
                                setPreviewCert({
                                  certificate_number: earnedCert.certificate_number,
                                  verification_code: earnedCert.verification_code,
                                  issued_at: earnedCert.issued_at,
                                  holder_name: profile?.full_name || "MyCareer Journey Member",
                                  course_title_id:
                                    item.course_title_id || earnedCert.course_title_id,
                                  course_title_en:
                                    item.course_title_en || earnedCert.course_title_en,
                                  issued_by: earnedCert.issued_by,
                                  status: earnedCert.status,
                                  source_type: "course",
                                  score_percentage: earnedCert.score_percentage,
                                })
                              }
                            >
                              <ShieldCheck className="h-4 w-4" />
                              {t("certificates.viewDownloadButton")}
                            </Button>
                          </div>
                        ) : (
                          <Button variant={inProgress ? "teal" : "navy"} className="w-full" asChild>
                            <Link to={`/dashboard/assessment/${item.id}`}>
                              <Sparkles className="h-4 w-4" />
                              {inProgress
                                ? t("assessment.resumeButton")
                                : latestCompleted
                                  ? t("assessment.retakeButton")
                                  : t("assessment.startButton")}
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}

            {/* Earned Digital Certificates Showcase inside Tab 2 */}
            <Card id="digital-certificates">
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base text-brand-navy">
                    <Award className="h-5 w-5 text-brand-teal" />
                    {t("certificates.assessmentSectionTitle")} ({myCertificates.length})
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {t("certificates.assessmentSectionDesc")}
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link to="/verify" target="_blank">
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t("certificates.openPublicVerify")}
                  </Link>
                </Button>
              </CardHeader>
              <CardContent>
                {myCertificates.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-brand-surface/50 px-4 py-8 text-center text-sm text-brand-muted">
                    {t("certificates.assessmentSectionEmpty")}
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {myCertificates.map((cert) => (
                      <CertificateCard
                        key={cert.id}
                        certificate={cert}
                        holderName={profile?.full_name || "MyCareer Journey Member"}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Saved Attempts History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("assessment.historyTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            {attempts.length === 0 ? (
              <p className="text-sm text-brand-muted">{t("assessment.historyEmpty")}</p>
            ) : (
              <div className="space-y-2.5">
                {attempts.map((att) => {
                  const asm = assessmentById.get(att.assessment_id);
                  const isCourseAsm = asm?.assessment_type === "course";
                  const passed =
                    isCourseAsm &&
                    att.status === "completed" &&
                    (att.is_passed || att.total_score >= (asm?.passing_score ?? 75));

                  return (
                    <div
                      key={att.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-brand-surface px-4 py-3 text-sm"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-brand-ink">
                            {language === "id"
                              ? att.assessment_title_id
                              : att.assessment_title_en}
                          </p>
                          <Badge variant={isCourseAsm ? "teal" : "outline"} className="text-[10px]">
                            {isCourseAsm
                              ? t("assessment.typeCourseLabel")
                              : t("assessment.typeBasicLabel")}
                          </Badge>
                        </div>
                        <p className="text-xs text-brand-muted">
                          {new Date(att.started_at).toLocaleString(
                            language === "id" ? "id-ID" : "en-US",
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {isCourseAsm && att.status === "completed" && (
                          <Badge variant={passed ? "teal" : "destructive"}>
                            {passed ? t("assessment.passedBadge") : t("assessment.failedBadge")}
                          </Badge>
                        )}
                        <Badge variant={att.status === "completed" ? "navy" : "warning"}>
                          {att.status === "completed" ? `${att.total_score}%` : att.status}
                        </Badge>
                        {att.status === "completed" ? (
                          <Button variant="outline" size="sm" asChild>
                            <Link to={`/dashboard/assessment/result/${att.id}`}>
                              {t("assessment.viewResultButton")}
                            </Link>
                          </Button>
                        ) : (
                          <Button variant="outline" size="sm" asChild>
                            <Link to={`/dashboard/assessment/${att.assessment_id}`}>
                              {t("assessment.resumeButton")}
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <DigitalCertificateModal
        open={Boolean(previewCert)}
        onOpenChange={(open) => !open && setPreviewCert(null)}
        certificate={previewCert}
      />
    </div>
  );
}
