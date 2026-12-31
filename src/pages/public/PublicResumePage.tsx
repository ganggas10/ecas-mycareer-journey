import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Award, ExternalLink, Lock, Printer } from "lucide-react";
import { resumeService } from "@/services/resume.service";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function PublicResumePage() {
  const { token } = useParams<{ token: string }>();
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";

  const { data: resume, isLoading } = useQuery({
    queryKey: ["public-shared-resume", token],
    queryFn: () => resumeService.getSharedResume(token!),
    enabled: Boolean(token),
  });

  if (isLoading) {
    return (
      <div className="container py-16">
        <LoadingSpinner />
      </div>
    );
  }

  if (!resume) {
    return (
      <div className="container max-w-2xl py-20">
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title={t("cvBuilder.publicNotFoundTitle")}
          description={t("cvBuilder.publicNotFoundDesc")}
          action={
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft className="h-4 w-4" />
                {t("portfolio.backToHome")}
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container max-w-4xl space-y-5 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-muted hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("portfolio.backToHome")}
        </Link>
        <div className="flex flex-wrap gap-2">
          {resume.portfolio_slug && (
            <Button size="sm" variant="outline" asChild>
              <Link to={`/portfolio/${resume.portfolio_slug}`}>
                <ExternalLink className="h-4 w-4" />
                {t("certificates.viewPublicPortfolio")}
              </Link>
            </Button>
          )}
          <Button
            size="sm"
            variant="navy"
            onClick={() => resumeService.printAtsPdf(resume, isId)}
          >
            <Printer className="h-4 w-4" />
            {t("cvBuilder.exportPdfButton")}
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden border border-border bg-white p-6 text-slate-900 shadow-card sm:p-10">
        <div className="space-y-6">
          <div className="border-b-2 border-[#152C4A] pb-4">
            <h1 className="text-3xl font-extrabold text-slate-900">{resume.full_name}</h1>
            {resume.headline && (
              <p className="mt-1 text-base font-semibold text-slate-700">{resume.headline}</p>
            )}
            <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              {[
                resume.location,
                resume.email_display,
                resume.phone,
                resume.linkedin_url,
                resume.github_url,
                resume.website_url,
              ]
                .filter(Boolean)
                .map((v, i) => (
                  <span key={i}>{v}</span>
                ))}
            </p>
          </div>

          {resume.summary && (
            <section className="space-y-1.5">
              <h2 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#152C4A]">
                {t("cvBuilder.summaryLabel")}
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {resume.summary}
              </p>
            </section>
          )}

          {resume.experiences.length > 0 && (
            <section className="space-y-3">
              <h2 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#152C4A]">
                {t("cvBuilder.sectionExperience")}
              </h2>
              {resume.experiences.map((ex, i) => (
                <div key={i} className="space-y-0.5 text-sm">
                  <div className="flex flex-wrap justify-between gap-2 font-bold">
                    <span>
                      {ex.title} — {ex.company}
                    </span>
                    <span className="text-xs font-medium text-slate-600">{ex.period}</span>
                  </div>
                  {ex.description && (
                    <p className="whitespace-pre-line text-xs text-slate-700">{ex.description}</p>
                  )}
                </div>
              ))}
            </section>
          )}

          {resume.educations.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#152C4A]">
                {t("cvBuilder.sectionEducation")}
              </h2>
              {resume.educations.map((ed, i) => (
                <div key={i} className="flex flex-wrap justify-between gap-2 text-sm">
                  <div>
                    <p className="font-bold">{ed.school}</p>
                    <p className="text-xs text-slate-600">
                      {ed.degree} {ed.field ? `— ${ed.field}` : ""}
                    </p>
                  </div>
                  <span className="text-xs text-slate-600">{ed.year}</span>
                </div>
              ))}
            </section>
          )}

          {resume.skills.length > 0 && (
            <section className="space-y-1.5">
              <h2 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#152C4A]">
                {t("cvBuilder.sectionSkills")}
              </h2>
              <p className="text-sm text-slate-700">{resume.skills.join(" • ")}</p>
            </section>
          )}

          {resume.projects.length > 0 && (
            <section className="space-y-2.5">
              <h2 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#152C4A]">
                {t("cvBuilder.sectionProjects")}
              </h2>
              {resume.projects.map((pr, i) => (
                <div key={i} className="space-y-0.5 text-sm">
                  <div className="flex flex-wrap justify-between gap-2 font-bold">
                    <span>{pr.title}</span>
                    <span className="text-xs font-normal text-slate-500">{pr.category}</span>
                  </div>
                  {pr.description && <p className="text-xs text-slate-700">{pr.description}</p>}
                </div>
              ))}
            </section>
          )}

          {resume.certificates.length > 0 && (
            <section className="space-y-2">
              <h2 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-[#152C4A]">
                {t("cvBuilder.sectionCertificates")}
              </h2>
              {resume.certificates.map((c) => (
                <div
                  key={c.certificate_number}
                  className="flex flex-wrap items-center justify-between gap-2 text-sm"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Award className="h-4 w-4 text-[#0d9488]" />
                    {isId ? c.title_id : c.title_en}
                    {c.score_percentage != null && ` (${Math.round(Number(c.score_percentage))}%)`}
                  </span>
                  <Link
                    to={`/verify/${encodeURIComponent(c.verification_code)}`}
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#0d9488] hover:underline"
                  >
                    {c.verification_code}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </section>
          )}
        </div>
      </Card>
    </div>
  );
}
