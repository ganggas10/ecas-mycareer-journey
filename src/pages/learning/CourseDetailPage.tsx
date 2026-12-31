import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCourseDetail, useEnrollCourse } from "@/hooks/useCourses";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseProgressBar } from "@/components/learning/CourseProgressBar";
import { CourseQuizRunner } from "@/components/learning/CourseQuizRunner";
import { DigitalCertificateModal } from "@/components/certificates/DigitalCertificateModal";

export default function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const { t, i18n } = useTranslation();
  const { userId, profile } = useAuth();
  const { data, isLoading, error, refetch } = useCourseDetail(courseId, userId ?? undefined);
  const enrollMutation = useEnrollCourse(userId ?? undefined);
  const [enrollMessage, setEnrollMessage] = useState<string | null>(null);
  const [certModalOpen, setCertModalOpen] = useState(false);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }
  if (!data) {
    return <ErrorState message={t("learning.notFoundError")} />;
  }

  const {
    course,
    modules,
    orderedLessons,
    enrollment,
    completedLessonIds,
    progressPercentage,
    nextLessonId,
    certificate,
    linkedAssessment,
    courseAssessmentPassed,
    bestAssessmentScore,
  } = data;

  const isId = i18n.language === "id";
  const title = isId ? course.title_id : course.title_en;
  const description = isId ? course.description_id : course.description_en;
  const isDemo = title.toLowerCase().includes("[demo]");
  const completedSet = new Set(completedLessonIds);
  const totalMinutes = orderedLessons.reduce((sum, l) => sum + (l.duration_minutes || 0), 0);

  const handleEnroll = async () => {
    setEnrollMessage(null);
    await enrollMutation.mutateAsync(course.id);
    setEnrollMessage(t("learning.enrollSuccess"));
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/dashboard/learning"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-muted hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("learning.backToCatalog")}
        </Link>
      </div>

      <PageHeader
        eyebrow={t(`learning.categories.${course.category}`, { defaultValue: course.category })}
        title={title}
        description={description}
        actions={
          enrollment && nextLessonId ? (
            <Button asChild>
              <Link to={`/dashboard/lessons/${nextLessonId}`}>
                <PlayCircle className="h-4 w-4" />
                {progressPercentage === 100
                  ? t("learning.reviewCourse")
                  : completedLessonIds.length > 0
                    ? t("learning.resumeLesson")
                    : t("learning.startLearning")}
              </Link>
            </Button>
          ) : (
            <Button onClick={handleEnroll} disabled={enrollMutation.isPending}>
              {enrollMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("learning.enrolling")}
                </>
              ) : (
                t("learning.enrollNow")
              )}
            </Button>
          )
        }
      />

      {/* Metadata Badges */}
      <div className="flex flex-wrap items-center gap-2">
        {isDemo && <Badge variant="navy">{t("learning.demoBadge")}</Badge>}
        <Badge variant={course.is_free ? "teal" : "purple"}>
          {course.is_free ? t("learning.freeBadge") : t("learning.premiumBadge")}
        </Badge>
        <Badge variant="outline">
          {t(`learning.difficulty.${course.difficulty}`, { defaultValue: course.difficulty })}
        </Badge>
        <Badge variant="outline">
          <BookOpen className="h-3 w-3" />
          {t("learning.modulesCount", { count: modules.length })} ·{" "}
          {t("learning.lessonsCount", { count: orderedLessons.length })}
        </Badge>
        <Badge variant="outline">
          <Clock className="h-3 w-3" />
          {t("learning.minutesCount", { count: totalMinutes })}
        </Badge>
      </div>

      {enrollMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{enrollMessage}</span>
        </div>
      )}

      {/* Progress / Completion / Certificate Banner */}
      {enrollment && (
        <Card>
          <CardContent className="space-y-4 p-5">
            <CourseProgressBar
              percent={progressPercentage}
              label={t("learning.progressLabel", { percent: progressPercentage })}
            />

            {progressPercentage === 100 && (
              <div className="flex flex-col gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <Award className="mt-0.5 h-5 w-5 shrink-0 text-brand-teal" />
                  <div>
                    <p className="text-sm font-semibold text-brand-navy">
                      {certificate
                        ? t("learning.statusPassedCert")
                        : t("learning.videoCompletedReadyTitle")}
                    </p>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      {certificate
                        ? t("learning.certificateNumber", { number: certificate.certificate_number })
                        : linkedAssessment
                          ? t("learning.videoCompletedReadyDesc", {
                              score: linkedAssessment.passing_score,
                            })
                          : t("certificates.learningTakeAssessmentHint")}
                    </p>
                    {bestAssessmentScore !== null && !certificate && (
                      <p className="mt-1 text-xs font-medium text-amber-700">
                        {t("learning.bestScoreSoFar", { score: bestAssessmentScore })}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  {certificate ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="teal"
                      onClick={() => setCertModalOpen(true)}
                    >
                      <Award className="h-4 w-4" />
                      {t("certificates.viewDownloadButton")}
                    </Button>
                  ) : linkedAssessment ? (
                    <Button type="button" size="sm" variant="navy" asChild>
                      <Link to={`/dashboard/assessment/${linkedAssessment.id}`}>
                        <Sparkles className="h-4 w-4" />
                        {courseAssessmentPassed
                          ? t("learning.viewAssessmentResult")
                          : t("learning.proceedToAssessmentCta")}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  ) : (
                    <Button type="button" size="sm" variant="navy" asChild>
                      <Link to="/dashboard/assessment?tab=course">
                        <Award className="h-4 w-4" />
                        {t("certificates.goToAssessmentForCert")}
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {certificate && (
        <DigitalCertificateModal
          open={certModalOpen}
          onOpenChange={setCertModalOpen}
          certificate={{
            certificate_number: certificate.certificate_number,
            verification_code: certificate.verification_code,
            issued_at: certificate.issued_at,
            holder_name: profile?.full_name || "MyCareer Journey Member",
            course_title_id: course.title_id,
            course_title_en: course.title_en,
            issued_by: certificate.issued_by,
            status: certificate.status,
            source_type: "course",
            score_percentage: certificate.score_percentage,
          }}
        />
      )}

      {/* Curriculum & Modules */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">{t("learning.curriculumTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {modules.length === 0 ? (
            <p className="text-sm text-brand-muted">{t("learning.noModulesYet")}</p>
          ) : (
            modules.map((mod, mIdx) => {
              const modTitle = isId ? mod.title_id : mod.title_en;
              return (
                <div
                  key={mod.id}
                  className="overflow-hidden rounded-xl border border-border bg-slate-50/40"
                >
                  <div className="flex items-center justify-between border-b border-border bg-white px-4 py-3">
                    <h3 className="text-sm font-bold text-brand-ink">
                      {mIdx + 1}. {modTitle}
                    </h3>
                    <span className="text-xs text-brand-muted">
                      {t("learning.lessonsCount", { count: mod.lessons.length })}
                    </span>
                  </div>
                  <ul className="divide-y divide-border/70">
                    {mod.lessons.map((lesson) => {
                      const lessonTitle = isId ? lesson.title_id : lesson.title_en;
                      const isDone = completedSet.has(lesson.id);
                      return (
                        <li
                          key={lesson.id}
                          className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 hover:bg-slate-50"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {isDone ? (
                              <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-teal" />
                            ) : (
                              <Circle className="h-5 w-5 shrink-0 text-slate-300" />
                            )}
                            <div className="min-w-0">
                              <Link
                                to={`/dashboard/lessons/${lesson.id}`}
                                className="block truncate text-sm font-medium text-brand-ink hover:text-primary"
                              >
                                {lessonTitle}
                              </Link>
                              <span className="inline-flex items-center gap-1 text-xs text-brand-muted">
                                <Clock className="h-3 w-3" />
                                {t("learning.minutesCount", { count: lesson.duration_minutes })}
                              </span>
                            </div>
                          </div>

                          <Button asChild size="sm" variant={isDone ? "outline" : "default"}>
                            <Link to={`/dashboard/lessons/${lesson.id}`}>
                              <PlayCircle className="h-4 w-4" />
                              {isDone ? t("learning.lessonCompleted") : t("learning.startLearning")}
                            </Link>
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {enrollment && <CourseQuizRunner courseId={course.id} />}
    </div>
  );
}
