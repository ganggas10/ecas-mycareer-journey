import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
}

export function StatCard({ label, value, subtitle, icon }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between text-xs font-semibold text-brand-muted">
          <span>{label}</span>
          <span className="text-brand-teal">{icon}</span>
        </div>
        <p className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-brand-muted">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}
