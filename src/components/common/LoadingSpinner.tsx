import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";

export function LoadingSpinner({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-brand-muted">
      <Loader2 className="h-7 w-7 animate-spin text-primary" />
      <p className="text-sm font-medium">{label || t("status.loading")}</p>
    </div>
  );
}
