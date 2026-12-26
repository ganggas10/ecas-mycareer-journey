import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, CheckCircle2, ClipboardList, Info, Sparkles } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { usePublishedAssessments, useUserAssessmentHistory } from "@/hooks/useAssessment";
import { useLanguage } from "@/hooks/useLanguage";
import type { AssessmentCategory } from "@/types/assessment";
import { cn } from "@/lib/utils";

const CATEGORIES: Array<"all" | AssessmentCategory> = [
  "all",
  "personality",
  "interest",
  "talent",
  "basic_skills",
  "digital_literacy",
  "career_aptitude",
  "entrepreneurship",
];

export default function AssessmentListPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState<"all" | AssessmentCategory>("all");

  const { data: assessments, isLoading, isError, refetch } = usePublishedAssessments();
  const { data: attempts } = useUserAssessmentHistory();

  const filtered = (assessments ?? []).filter(
    (a) => selectedCategory === "all" || a.category === selectedCategory
  );

  return (
    <div>
      <PageHeader
        eyebrow={t("assessment.eyebrow")}
        title={t("assessment.listTitle")}
        description={t("assessment.listSubtitle")}
      />

      <div className="container space-y-6 py-8">
        {/* Non-Diagnostic Disclaimer */}
        <div
          role="note"
          className="flex items-start gap-3 rounded-xl border border-brand-blue/25 bg-brand-blue/5 p-4 text-sm text-brand-ink"
        >
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-blue" />
          <div>
            <p className="font-bold text-brand-navy">{t("assessment.disclaimerTitle")}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
              {t("assessment.disclaimerDesc")}
            </p>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                selectedCategory === cat
                  ? "border-brand-navy bg-brand-navy text-white"
                  : "border-border bg-white text-brand-muted hover:text-brand-ink"
              )}
            >
              {cat === "all" ? t("assessment.allCategories") : t(`assessment.categories.${cat}`)}
            </button>
          ))}
        </div>

        {/* Assessments Grid */}
        {isLoading ? (
          <LoadingSpinner />
        ) : isError ? (
          <ErrorState onRetry={() => void refetch()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="h-6 w-6" />}
            title={t("assessment.emptyListTitle")}
            description={t("assessment.emptyListDesc")}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => {
              const title = language === "id" ? item.title_id : item.title_en;
              const desc = language === "id" ? item.description_id : item.description_en;
              const matchingAttempts = (attempts ?? []).filter((a) => a.assessment_id === item.id);
              const inProgress = matchingAttempts.find((a) => a.status === "in_progress");
              const latestCompleted = matchingAttempts.find((a) => a.status === "completed");

              return (
                <Card key={item.id} className="flex flex-col justify-between transition hover:shadow-card">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="teal">{t(`assessment.categories.${item.category}`)}</Badge>
                      <span className="text-xs font-medium text-brand-muted">
                        {t("assessment.questionsCount", { count: item.question_count ?? 0 })}
                      </span>
                    </div>
                    <CardTitle className="pt-3 text-base">{title}</CardTitle>
                    <CardDescription className="pt-1 leading-relaxed">{desc}</CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-2.5">
                    {latestCompleted && (
                      <div className="flex items-center justify-between rounded-lg bg-brand-teal/10 px-3 py-2 text-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-brand-navy">
                          <CheckCircle2 className="h-3.5 w-3.5 text-brand-teal" />
                          {latestCompleted.total_score}%
                        </span>
                        <Link
                          to={`/dashboard/assessment/result/${latestCompleted.id}`}
                          className="font-semibold text-brand-teal hover:underline"
                        >
                          {t("assessment.viewResultButton")}
                        </Link>
                      </div>
                    )}

                    <Button variant={inProgress ? "teal" : "navy"} className="w-full" asChild>
                      <Link to={`/dashboard/assessment/${item.id}`}>
                        <Sparkles className="h-4 w-4" />
                        {inProgress
                          ? t("assessment.resumeButton")
                          : latestCompleted
                            ? t("assessment.retakeButton")
                            : t("assessment.startButton")}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Saved Attempts History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("assessment.historyTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            {!attempts || attempts.length === 0 ? (
              <p className="text-sm text-brand-muted">{t("assessment.historyEmpty")}</p>
            ) : (
              <div className="space-y-2.5">
                {attempts.map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-brand-surface px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="font-bold text-brand-ink">
                        {language === "id" ? att.assessment_title_id : att.assessment_title_en}
                      </p>
                      <p className="text-xs text-brand-muted">
                        {new Date(att.started_at).toLocaleString(language === "id" ? "id-ID" : "en-US")}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={att.status === "completed" ? "teal" : "warning"}>
                        {att.status === "completed" ? `${att.total_score}%` : att.status}
                      </Badge>
                      {att.status === "completed" ? (
                        <Button variant="outline" size="sm" asChild>
                          <Link to={`/dashboard/assessment/result/${att.id}`}>
                            {t("assessment.viewResultButton")}
                          </Link>
                        </Button>
                      ) : (
                        <Button variant="teal" size="sm" asChild>
                          <Link to={`/dashboard/assessment/${att.assessment_id}`}>
                            {t("assessment.resumeButton")}
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
