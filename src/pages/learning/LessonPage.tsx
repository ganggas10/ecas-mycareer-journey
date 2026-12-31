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
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useLessonContext, useToggleLessonCompletion } from "@/hooks/useCourses";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { LessonSidebar } from "@/components/learning/LessonSidebar";
import { VideoPlayerWrapper } from "@/components/learning/VideoPlayerWrapper";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function LessonPage() {
  const { lessonId } = useParams<{ lessonId: string }>();
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useLessonContext(lessonId, userId ?? undefined);
  const toggleMutation = useToggleLessonCompletion(userId ?? undefined);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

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

  const { lesson, module: mod, courseDetail, prevLesson, nextLesson, isCompleted } = data;
  const isId = i18n.language === "id";
  const courseTitle = isId ? courseDetail.course.title_id : courseDetail.course.title_en;
  const moduleTitle = isId ? mod.title_id : mod.title_en;
  const lessonTitle = isId ? lesson.title_id : lesson.title_en;
  const lessonContent = isId ? lesson.content_id : lesson.content_en;

  const handleToggleComplete = async () => {
    setStatusNotice(null);
    await toggleMutation.mutateAsync({
      courseId: courseDetail.course.id,
      lessonId: lesson.id,
      completed: !isCompleted,
    });
    setStatusNotice(t("learning.progressSaved"));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[290px_1fr]">
      {/* Lesson Sidebar */}
      <div className="order-2 lg:order-1">
        <LessonSidebar
          courseId={courseDetail.course.id}
          courseTitle={courseTitle}
          modules={courseDetail.modules}
          activeLessonId={lesson.id}
          completedLessonIds={courseDetail.completedLessonIds}
          progressPercentage={courseDetail.progressPercentage}
        />
      </div>

      {/* Main Lesson Content */}
      <div className="order-1 space-y-6 lg:order-2">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="navy">{moduleTitle}</Badge>
            <Badge variant="outline">
              <Clock className="h-3 w-3" />
              {t("learning.minutesCount", { count: lesson.duration_minutes })}
            </Badge>
            {isCompleted && (
              <Badge variant="teal">
                <CheckCircle2 className="h-3 w-3" />
                {t("learning.lessonCompleted")}
              </Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink">{lessonTitle}</h1>
        </div>

        <VideoPlayerWrapper videoUrl={lesson.video_url} title={lessonTitle} />

        <Card>
          <CardHeader className="flex flex-row items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">{t("learning.readingTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 whitespace-pre-line text-sm leading-relaxed text-brand-ink">
              {lessonContent}
            </div>
          </CardContent>
        </Card>

        {statusNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusNotice}</span>
          </div>
        )}

        {/* Course 100% Completed CTA -> Proceed directly to Course Assessment */}
        {courseDetail.progressPercentage === 100 && (
          <div className="flex flex-col gap-3 rounded-2xl border-2 border-brand-teal/40 bg-gradient-to-r from-brand-navy to-slate-900 p-5 text-white shadow-card sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-teal/20 text-teal-300">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold">
                  {courseDetail.certificate
                    ? t("learning.statusPassedCert")
                    : t("learning.videoCompletedReadyTitle")}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  {courseDetail.certificate
                    ? t("learning.certificateNumber", {
                        number: courseDetail.certificate.certificate_number,
                      })
                    : courseDetail.linkedAssessment
                      ? t("learning.videoCompletedReadyDesc", {
                          score: courseDetail.linkedAssessment.passing_score,
                        })
                      : t("certificates.learningTakeAssessmentHint")}
                </p>
              </div>
            </div>

            {courseDetail.certificate ? (
              <Button asChild size="sm" variant="teal">
                <Link to={`/dashboard/courses/${courseDetail.course.id}`}>
                  <Award className="h-4 w-4" />
                  {t("certificates.viewDownloadButton")}
                </Link>
              </Button>
            ) : courseDetail.linkedAssessment ? (
              <Button asChild size="sm" variant="teal">
                <Link to={`/dashboard/assessment/${courseDetail.linkedAssessment.id}`}>
                  <Sparkles className="h-4 w-4" />
                  {t("learning.proceedToAssessmentCta")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : null}
          </div>
        )}

        {/* Completion Action + Prev / Next Navigation */}
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant={isCompleted ? "outline" : "default"}
            disabled={toggleMutation.isPending}
            onClick={handleToggleComplete}
          >
            {toggleMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("learning.updatingProgress")}
              </>
            ) : isCompleted ? (
              <>
                <Circle className="h-4 w-4" />
                {t("learning.markIncomplete")}
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {t("learning.markComplete")}
              </>
            )}
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            {prevLesson && (
              <Button asChild size="sm" variant="outline">
                <Link to={`/dashboard/lessons/${prevLesson.id}`}>
                  <ArrowLeft className="h-4 w-4" />
                  {t("learning.prevLesson")}
                </Link>
              </Button>
            )}
            {nextLesson ? (
              <Button asChild size="sm">
                <Link to={`/dashboard/lessons/${nextLesson.id}`}>
                  {t("learning.nextLesson")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            ) : (
              <Button asChild size="sm" variant="outline">
                <Link to={`/dashboard/courses/${courseDetail.course.id}`}>
                  {t("learning.backToCourse")}
                </Link>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
