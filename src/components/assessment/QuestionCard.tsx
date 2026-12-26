import { CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import type { AssessmentQuestionWithOptions } from "@/types/assessment";
import { cn } from "@/lib/utils";

interface QuestionCardProps {
  question: AssessmentQuestionWithOptions;
  selectedOptionId: string | undefined;
  onSelect: (optionId: string) => void;
  disabled?: boolean;
}

export function QuestionCard({
  question,
  selectedOptionId,
  onSelect,
  disabled = false,
}: QuestionCardProps) {
  const { language } = useLanguage();
  const promptText = language === "id" ? question.question_id : question.question_en;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold leading-snug text-brand-navy sm:text-xl">{promptText}</h2>

      <div className="space-y-2.5" role="radiogroup" aria-label={promptText}>
        {question.options.map((opt, idx) => {
          const optText = language === "id" ? opt.option_id : opt.option_en;
          const isSelected = selectedOptionId === opt.id;
          const letter = String.fromCharCode(65 + idx);

          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={disabled}
              onClick={() => onSelect(opt.id)}
              className={cn(
                "flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left text-sm transition",
                isSelected
                  ? "border-brand-teal bg-brand-teal/10 font-semibold text-brand-navy ring-2 ring-brand-teal/25"
                  : "border-border bg-white text-brand-ink hover:border-brand-navy/40"
              )}
            >
              <span className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                    isSelected ? "bg-brand-teal text-white" : "bg-muted text-brand-muted"
                  )}
                >
                  {letter}
                </span>
                <span>{optText}</span>
              </span>
              {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-teal" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
