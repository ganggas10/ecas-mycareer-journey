import type { ReactNode } from "react";

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions }: PageHeaderProps) {
  return (
    <div className="border-b border-border bg-white">
      <div className="container flex flex-col gap-3.5 py-5 sm:gap-4 sm:py-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          {eyebrow && (
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-brand-teal sm:mb-1.5 sm:text-xs">
              {eyebrow}
            </p>
          )}
          <h1 className="break-words text-[clamp(1.375rem,3.4vw,1.875rem)] font-extrabold leading-tight tracking-tight text-brand-navy">
            {title}
          </h1>
          {description && (
            <p className="mt-1.5 break-words text-sm leading-relaxed text-brand-muted sm:text-base">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
