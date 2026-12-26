import { useTranslation } from "react-i18next";
import { CheckCircle2, Clock, FileEdit, Send } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";

interface ReviewStatusBadgeProps {
  status: string | null | undefined;
}

export function ReviewStatusBadge({ status }: ReviewStatusBadgeProps) {
  const { t } = useTranslation();
  const normalized = status || "not_started";

  let variant: BadgeProps["variant"] = "outline";
  let Icon = Clock;

  switch (normalized) {
    case "approved":
      variant = "teal";
      Icon = CheckCircle2;
      break;
    case "under_review":
      variant = "purple";
      Icon = Clock;
      break;
    case "revision_required":
      variant = "warning";
      Icon = FileEdit;
      break;
    case "submitted":
      variant = "default";
      Icon = Send;
      break;
    default:
      variant = "outline";
      Icon = Clock;
  }

  return (
    <Badge variant={variant}>
      <Icon className="h-3 w-3" />
      {t(`projects.status.${normalized}`, { defaultValue: normalized })}
    </Badge>
  );
}
