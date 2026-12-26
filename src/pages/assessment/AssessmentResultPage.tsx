import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Briefcase,
  CheckCircle2,
  Compass,
  GraduationCap,
  Info,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SkillScoreChart } from "@/components/assessment/SkillScoreChart";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useLanguage } from "@/hooks/useLanguage";

export default function AssessmentResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { data, isLoading, isError, refetch } = useAssessmentResult(attemptId);

  if (isLoading) return <LoadingSpinner />;

  if (isError || !data) {
    return (
      <div className="container py-12">
        <ErrorState message={t("assessment.notFoundError")} onRetry={() => void refetch()} />
      </div>
    );
  }

  const { result, attempt, assessment } = data;
  const assessmentTitle = language === "id" ? assessment.title_id : assessment.title_en;
  const summary = language === "id" ? result.result_summary_id : result.result_summary_en;

  const careerRecs = result.career_recommendations.filter((r) => !r.startsWith("Course:"));
  const learningRecs = result.career_recommendations
    .filter((r) => r.startsWith("Course:"))
    .map((r) => r.replace(/^Course:\s*/, ""));

  return (
    <div>
      <PageHeader
        eyebrow={t("assessment.resultEyebrow")}
        title={assessmentTitle}
        description={summary}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/dashboard/assessment">
              <ArrowLeft className="h-4 w-4" />
              {t("assessment.backToList")}
            </Link>
          </Button>
        }
      />

      <div className="container space-y-6 py-8">
        {/* Top Score & Educational Notice */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="bg-brand-navy text-white lg:col-span-4">
            <CardContent className="flex h-full flex-col justify-between p-6">
              <div>
                <Badge className="border-white/20 bg-white/10 text-teal-200">
                  {t(`assessment.categories.${assessment.category}`)}
                </Badge>
                <p className="mt-4 text-xs uppercase tracking-wider text-slate-300">
                  {t("assessment.resultScoreLabel")}
                </p>
                <p className="mt-1 text-5xl font-extrabold text-teal-300">{attempt.total_score}%</p>
              </div>
              <p className="mt-6 text-xs text-slate-300">
                {attempt.completed_at
                  ? new Date(attempt.completed_at).toLocaleString(
                      language === "id" ? "id-ID" : "en-US"
                    )
                  : ""}
              </p>
            </CardContent>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="h-4 w-4 text-brand-teal" />
                {t("assessment.skillChartTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SkillScoreChart scores={result.skill_scores} />
            </CardContent>
          </Card>
        </div>

        {/* Strengths & Development Areas */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-brand-teal/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-brand-navy">
                <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                {t("assessment.strengthsTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-brand-ink">
                {result.strengths.map((item) => (
                  <li key={item} className="rounded-lg bg-brand-teal/5 px-3.5 py-2.5 capitalize">
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card className="border-amber-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-brand-navy">
                <TrendingUp className="h-4 w-4 text-amber-600" />
                {t("assessment.improvementsTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-brand-ink">
                {result.improvement_areas.map((item) => (
                  <li key={item} className="rounded-lg bg-amber-50 px-3.5 py-2.5 capitalize">
                    {item}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Career & Learning Recommendations */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Briefcase className="h-4 w-4 text-primary" />
                {t("assessment.careersTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {careerRecs.map((career) => (
                  <Badge key={career} variant="navy" className="px-3 py-1 text-xs">
                    {career}
                  </Badge>
                ))}
              </div>
              <Button variant="navy" size="sm" asChild>
                <Link to="/dashboard/roadmap">
                  <Compass className="h-4 w-4" />
                  {t("assessment.nextStepRoadmap")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <GraduationCap className="h-4 w-4 text-brand-purple" />
                {t("assessment.learningTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {learningRecs.map((course) => (
                  <Badge key={course} variant="purple" className="px-3 py-1 text-xs">
                    {course}
                  </Badge>
                ))}
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link to="/dashboard/learning">
                  {t("assessment.nextStepLearning")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Responsible Guidance Disclaimer */}
        <div className="flex items-start gap-3 rounded-xl border border-border bg-white p-4 text-xs text-brand-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-navy" />
          <p>{t("assessment.disclaimerDesc")}</p>
        </div>
      </div>
    </div>
  );
}
