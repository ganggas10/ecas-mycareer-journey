import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Briefcase, CheckCircle2, Clock, FileText, MessageSquare } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCareerPaths } from "@/hooks/useRoadmap";
import { useLanguage } from "@/hooks/useLanguage";

export default function CareerCenterPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { data: paths, isLoading } = useCareerPaths();

  const cvPoints = t("careerCenter.cvPoints", { returnObjects: true }) as string[];
  const interviewPoints = t("careerCenter.interviewPoints", { returnObjects: true }) as string[];

  return (
    <div>
      <PageHeader
        eyebrow={t("careerCenter.eyebrow")}
        title={t("careerCenter.title")}
        description={t("careerCenter.subtitle")}
        actions={
          <Button variant="navy" size="sm" asChild>
            <Link to="/dashboard/portfolio">{t("nav.portfolio")}</Link>
          </Button>
        }
      />

      <div className="container space-y-6 py-8">
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-brand-teal" />
                {t("careerCenter.cvTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-sm text-brand-ink">
                {cvPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-4 w-4 text-primary" />
                {t("careerCenter.interviewTitle")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2.5 text-sm text-brand-ink">
                {interviewPoints.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Recommended Skill Paths from Supabase */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Briefcase className="h-4 w-4 text-brand-navy" />
              {t("careerCenter.recommendedTracksTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <LoadingSpinner />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {(paths ?? []).map((p) => (
                  <div key={p.id} className="rounded-xl border border-border bg-brand-surface p-4">
                    <h3 className="text-sm font-bold text-brand-navy">
                      {language === "id" ? p.title_id : p.title_en}
                    </h3>
                    <p className="mt-1 text-xs text-brand-muted">
                      {language === "id" ? p.description_id : p.description_en}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {p.skill_requirements.map((s) => (
                        <Badge key={s} variant="outline">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Honest Verified Employer Opportunities Placeholder (No Fake Jobs) */}
        <Card className="border-dashed border-brand-purple/40 bg-brand-purple/5">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base text-brand-navy">
                <Clock className="h-4 w-4 text-brand-purple" />
                {t("careerCenter.jobsPlaceholderTitle")}
              </CardTitle>
              <Badge variant="purple">{t("actions.comingSoon")}</Badge>
            </div>
            <CardDescription className="pt-1 text-sm text-brand-ink">
              {t("careerCenter.jobsPlaceholderDesc")}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}
