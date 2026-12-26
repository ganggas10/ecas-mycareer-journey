import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Info } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useSubscriptionPlans } from "@/hooks/useSubscriptionPlans";
import { useLanguage } from "@/hooks/useLanguage";
import { formatCurrency } from "@/lib/utils";
import { isSupabaseConfigured } from "@/integrations/supabase/client";

export default function PricingPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { data: plans, isLoading, isError, refetch } = useSubscriptionPlans();
  const locale = language === "id" ? "id-ID" : "en-US";

  return (
    <div>
      <PageHeader
        eyebrow={t("pricing.eyebrow")}
        title={t("pricing.title")}
        description={t("pricing.description")}
      />

      <div className="container space-y-8 py-12">
        <div className="flex items-start gap-3 rounded-xl border border-brand-blue/25 bg-brand-blue/5 p-4 text-sm text-brand-ink">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-blue" />
          <div>
            <p className="font-bold text-brand-navy">{t("pricing.paymentNoticeTitle")}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
              {t("pricing.paymentNoticeDesc")}
            </p>
          </div>
        </div>

        {!isSupabaseConfigured ? (
          <EmptyState
            title={t("status.supabaseNotConfiguredTitle")}
            description={t("status.supabaseNotConfiguredDesc")}
          />
        ) : isLoading ? (
          <LoadingSpinner />
        ) : isError ? (
          <ErrorState message={t("pricing.loadError")} onRetry={() => void refetch()} />
        ) : !plans || plans.length === 0 ? (
          <EmptyState
            title={t("pricing.emptyPlansTitle")}
            description={t("pricing.emptyPlansDesc")}
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => {
              const isPopular = plan.name.toLowerCase() === "pro";
              return (
                <Card
                  key={plan.id}
                  className={
                    isPopular
                      ? "flex flex-col justify-between border-2 border-primary shadow-card"
                      : "flex flex-col justify-between"
                  }
                >
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      {isPopular && <Badge variant="default">{t("pricing.popular")}</Badge>}
                    </div>
                    <p className="pt-4 text-3xl font-extrabold text-brand-navy">
                      {formatCurrency(plan.price_monthly, plan.currency, locale)}
                      <span className="text-sm font-medium text-brand-muted">
                        {t("pricing.perMonth")}
                      </span>
                    </p>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between">
                    <ul className="space-y-3 text-sm text-brand-ink">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                    <Button
                      variant={isPopular ? "default" : "navy"}
                      className="mt-7 w-full"
                      asChild
                    >
                      <Link to="/register">{t("actions.choosePlan")}</Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
