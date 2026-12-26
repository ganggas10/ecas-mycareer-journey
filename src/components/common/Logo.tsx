import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface LogoProps {
  to?: string;
  compact?: boolean;
  className?: string;
}

export function Logo({ to = "/", compact = false, className }: LogoProps) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2.5", className)}>
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy text-white shadow-sm">
        <Compass className="h-5 w-5 text-teal-300" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <span className="block text-base font-extrabold tracking-tight text-brand-navy">
            MyCareer<span className="text-brand-teal">Journey</span>
          </span>
          <span className="hidden text-[10px] font-medium text-brand-muted sm:block">
            Start From Zero. Grow Into Someone.
          </span>
        </div>
      )}
    </Link>
  );
}
