import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse rounded-lg bg-slate-200/80", className)}
      aria-hidden="true"
    />
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true">
      <div className="border-b border-border bg-white py-7">
        <div className="container space-y-3">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-8 w-72 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
      </div>
      <div className="container space-y-6 py-2">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border border-border bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-5 w-5 rounded-md" />
              </div>
              <Skeleton className="mt-4 h-8 w-20" />
              <Skeleton className="mt-3 h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-white p-6 lg:col-span-2">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="mt-4 h-48 w-full rounded-xl" />
          </div>
          <div className="rounded-xl border border-border bg-white p-6">
            <Skeleton className="h-5 w-40" />
            <div className="mt-4 space-y-3">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PricingCardsSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-3" aria-busy="true">
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-xl border border-border bg-white p-6 shadow-soft">
          <Skeleton className="h-6 w-24" />
          <Skeleton className="mt-4 h-10 w-40" />
          <div className="mt-6 space-y-2.5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-4/6" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <Skeleton className="mt-6 h-10 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}
