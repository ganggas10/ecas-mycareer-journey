import { cn } from "@/lib/utils";

interface CourseProgressBarProps {
  percent: number;
  label?: string;
  className?: string;
}

export function CourseProgressBar({ percent, label, className }: CourseProgressBarProps) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <div className="flex items-center justify-between text-xs font-medium text-brand-muted">
          <span>{label}</span>
          <span className="font-semibold text-brand-ink">{safePercent}%</span>
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={safePercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            "h-full rounded-full transition-all duration-300",
            safePercent === 100 ? "bg-brand-teal" : "bg-primary",
          )}
          style={{ width: `${safePercent}%` }}
        />
      </div>
    </div>
  );
}
