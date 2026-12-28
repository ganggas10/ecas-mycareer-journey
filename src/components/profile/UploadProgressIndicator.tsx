import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

interface UploadProgressIndicatorProps {
  progress: number;
  label?: string;
}

export function UploadProgressIndicator({ progress, label }: UploadProgressIndicatorProps) {
  const { t } = useTranslation();
  const safeProgress = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div className="space-y-2 rounded-xl border border-brand-teal/30 bg-brand-teal/5 p-3.5" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-brand-ink">
        <span className="inline-flex items-center gap-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-brand-teal" />
          {label || t("profilePhoto.uploading")}
        </span>
        <span className="tabular-nums text-brand-teal">{safeProgress}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-brand-teal transition-all duration-200"
          style={{ width: `${safeProgress}%` }}
        />
      </div>
    </div>
  );
}
