import { useTranslation } from "react-i18next";

interface AssessmentProgressProps {
  currentIndex: number;
  totalQuestions: number;
  answeredCount: number;
}

export function AssessmentProgress({
  currentIndex,
  totalQuestions,
  answeredCount,
}: AssessmentProgressProps) {
  const { t } = useTranslation();
  const pct = totalQuestions > 0 ? Math.round(((currentIndex + 1) / totalQuestions) * 100) : 0;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-brand-navy">
        <span>
          {t("assessment.questionProgress", {
            current: currentIndex + 1,
            total: totalQuestions,
          })}
        </span>
        <span className="text-brand-muted">
          {t("assessment.answeredCount", { answered: answeredCount, total: totalQuestions })} ({pct}
          %)
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-brand-teal transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
