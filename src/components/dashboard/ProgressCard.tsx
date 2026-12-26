import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

interface ProgressCardProps {
  label: string;
  percentage: number;
  icon: ReactNode;
  footer?: ReactNode;
}

export function ProgressCard({ label, percentage, icon, footer }: ProgressCardProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)));
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
          <span>{label}</span>
          <span className="text-brand-teal">{icon}</span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">{clamped}%</p>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-brand-teal transition-all duration-300"
            style={{ width: `${clamped}%` }}
          />
        </div>
        {footer && <div className="mt-2.5 text-xs text-brand-muted">{footer}</div>}
      </CardContent>
    </Card>
  );
}
