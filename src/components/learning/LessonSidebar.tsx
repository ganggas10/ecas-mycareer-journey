import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Circle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { CourseProgressBar } from "@/components/learning/CourseProgressBar";
import type { ModuleWithLessons } from "@/services/course.service";

interface LessonSidebarProps {
  courseId: string;
  courseTitle: string;
  modules: ModuleWithLessons[];
  activeLessonId: string;
  completedLessonIds: string[];
  progressPercentage: number;
}

export function LessonSidebar({
  courseId,
  courseTitle,
  modules,
  activeLessonId,
  completedLessonIds,
  progressPercentage,
}: LessonSidebarProps) {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const completedSet = new Set(completedLessonIds);

  return (
    <aside className="rounded-2xl border border-border bg-white p-4 shadow-sm">
      <div className="mb-4 space-y-2 border-b border-border pb-4">
        <Link
          to={`/dashboard/courses/${courseId}`}
          className="text-xs font-semibold uppercase tracking-wide text-primary hover:underline"
        >
          ← {t("learning.backToCourse")}
        </Link>
        <h2 className="text-sm font-bold text-brand-ink">{courseTitle}</h2>
        <CourseProgressBar
          percent={progressPercentage}
          label={t("learning.progressLabel", { percent: progressPercentage })}
        />
      </div>

      <nav aria-label={t("learning.curriculumTitle")} className="space-y-4">
        {modules.map((mod) => {
          const modTitle = isId ? mod.title_id : mod.title_en;
          return (
            <div key={mod.id} className="space-y-1.5">
              <h3 className="px-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">
                {modTitle}
              </h3>
              <ul className="space-y-1">
                {mod.lessons.map((lesson) => {
                  const isActive = lesson.id === activeLessonId;
                  const isDone = completedSet.has(lesson.id);
                  const lessonTitle = isId ? lesson.title_id : lesson.title_en;
                  return (
                    <li key={lesson.id}>
                      <Link
                        to={`/dashboard/lessons/${lesson.id}`}
                        className={cn(
                          "flex items-start gap-2.5 rounded-xl px-2.5 py-2 text-xs transition-colors",
                          isActive
                            ? "bg-primary/10 font-semibold text-primary"
                            : "text-brand-ink hover:bg-slate-50",
                        )}
                      >
                        {isDone ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="leading-snug">{lessonTitle}</p>
                          <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-brand-muted">
                            <Clock className="h-3 w-3" />
                            {t("learning.minutesCount", { count: lesson.duration_minutes })}
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
