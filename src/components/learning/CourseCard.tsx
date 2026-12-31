import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Award, BookOpen, CheckCircle2, Clock, PlayCircle, Sparkles } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CourseProgressBar } from "@/components/learning/CourseProgressBar";
import type { CourseCatalogItem } from "@/services/course.service";

interface CourseCardProps {
  course: CourseCatalogItem;
  onEnroll?: (courseId: string) => void;
  isEnrolling?: boolean;
}

export function CourseCard({ course, onEnroll, isEnrolling }: CourseCardProps) {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const title = isId ? course.title_id : course.title_en;
  const description = isId ? course.description_id : course.description_en;
  const isDemo = title.toLowerCase().includes("[demo]");
  const isEnrolled = Boolean(course.enrollment);
  const isCompleted = course.enrollment?.status === "completed" || course.progressPercentage === 100;

  const categoryLabel = t(`learning.categories.${course.category}`, {
    defaultValue: course.category,
  });
  const difficultyLabel = t(`learning.difficulty.${course.difficulty}`, {
    defaultValue: course.difficulty,
  });

  return (
    <Card className="flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md">
      {course.thumbnail_url ? (
        <div className="h-36 w-full overflow-hidden border-b border-border bg-slate-100">
          <img
            src={course.thumbnail_url}
            alt={title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      ) : (
        <div className="flex h-28 items-center justify-between bg-gradient-to-br from-brand-navy via-brand-navy to-primary/90 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <BookOpen className="h-5 w-5" />
            </div>
            <span className="text-xs font-semibold uppercase tracking-wider text-white/85">
              {categoryLabel}
            </span>
          </div>
          {isDemo && (
            <Badge className="border-white/25 bg-white/15 text-white">
              {t("learning.demoBadge")}
            </Badge>
          )}
        </div>
      )}

      <CardHeader className="space-y-2.5 pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant={course.is_free ? "teal" : "purple"}>
            {course.is_free ? t("learning.freeBadge") : t("learning.premiumBadge")}
          </Badge>
          <Badge variant="outline">{difficultyLabel}</Badge>
          {course.hasCertificate || course.courseAssessmentPassed ? (
            <Badge variant="teal">
              <Award className="h-3 w-3" />
              {t("learning.statusPassedCert")}
            </Badge>
          ) : isCompleted ? (
            <Badge variant="purple">
              <CheckCircle2 className="h-3 w-3" />
              {t("learning.statusReadyAssessment")}
            </Badge>
          ) : isEnrolled ? (
            <Badge variant="navy">{t("learning.enrolledBadge")}</Badge>
          ) : (
            <Badge variant="outline">{t("learning.statusNotStarted")}</Badge>
          )}
        </div>
        <CardTitle className="line-clamp-2 text-base leading-snug">
          <Link to={`/dashboard/courses/${course.id}`} className="hover:text-primary">
            {title}
          </Link>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 space-y-4">
        <p className="line-clamp-3 text-sm text-brand-muted">{description}</p>

        <div className="flex flex-wrap items-center gap-4 text-xs text-brand-muted">
          <span className="inline-flex items-center gap-1">
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            {t("learning.lessonsCount", { count: course.totalLessons })}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-brand-teal" />
            {t("learning.minutesCount", { count: course.totalDurationMinutes })}
          </span>
        </div>

        {isEnrolled && (
          <CourseProgressBar
            percent={course.progressPercentage}
            label={t("learning.progressLabel", { percent: course.progressPercentage })}
          />
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
        {isCompleted && course.hasCertificate ? (
          <>
            <Button asChild size="sm" variant="teal" className="flex-1">
              <Link to={`/dashboard/courses/${course.id}`}>
                <Award className="h-4 w-4" />
                {t("certificates.viewDownloadButton")}
              </Link>
            </Button>
            {course.nextLessonId && (
              <Button asChild size="sm" variant="outline">
                <Link to={`/dashboard/lessons/${course.nextLessonId}`}>
                  {t("learning.reviewCourse")}
                </Link>
              </Button>
            )}
          </>
        ) : isCompleted && course.linkedAssessment ? (
          <>
            <Button asChild size="sm" variant="navy" className="flex-1">
              <Link to={`/dashboard/assessment/${course.linkedAssessment.id}`}>
                <Sparkles className="h-4 w-4" />
                {t("learning.proceedToAssessmentCta")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={`/dashboard/courses/${course.id}`}>{t("learning.viewCourse")}</Link>
            </Button>
          </>
        ) : isEnrolled && course.nextLessonId ? (
          <>
            <Button asChild size="sm" className="flex-1">
              <Link to={`/dashboard/lessons/${course.nextLessonId}`}>
                <PlayCircle className="h-4 w-4" />
                {isCompleted
                  ? t("learning.reviewCourse")
                  : course.completedLessons > 0
                    ? t("learning.resumeLesson")
                    : t("learning.startLearning")}
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link to={`/dashboard/courses/${course.id}`}>{t("learning.viewCourse")}</Link>
            </Button>
          </>
        ) : (
          <>
            <Button asChild size="sm" variant="outline" className="flex-1">
              <Link to={`/dashboard/courses/${course.id}`}>{t("learning.viewCourse")}</Link>
            </Button>
            {onEnroll && (
              <Button
                size="sm"
                className="flex-1"
                disabled={isEnrolling}
                onClick={() => onEnroll(course.id)}
              >
                {isEnrolling ? t("learning.enrolling") : t("learning.enrollNow")}
              </Button>
            )}
          </>
        )}
      </CardFooter>
    </Card>
  );
}
