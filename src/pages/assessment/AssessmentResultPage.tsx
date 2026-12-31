import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  ExternalLink,
  GraduationCap,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SkillScoreChart } from "@/components/assessment/SkillScoreChart";
import { DigitalCertificateModal } from "@/components/certificates/DigitalCertificateModal";
import { useAuth } from "@/hooks/useAuth";
import { useAssessmentResult } from "@/hooks/useAssessment";
import { useLanguage } from "@/hooks/useLanguage";
import { certificateService } from "@/services/certificate.service";

export default function AssessmentResultPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { userId, profile } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading, isError, refetch } = useAssessmentResult(attemptId);
  const { data: myCerts = [] } = useQuery({
    queryKey: ["my-certificates", userId],
    queryFn: () => certificateService.listMyCertificates(userId!),
    enabled: Boolean(userId),
  });

  const [issuingCert, setIssuingCert] = useState(false);
  const [certError, setCertError] = useState<string | null>(null);
  const [certModalOpen, setCertModalOpen] = useState(false);
  const autoIssueTriedRef = useRef(false);

  const isCourseAssessment = data?.assessment.assessment_type === "course";
  const passingScore = data?.assessment.passing_score ?? 75;
  const isPassed = Boolean(
    data &&
      isCourseAssessment &&
      (data.attempt.is_passed || data.attempt.total_score >= passingScore),
  );

  const issuedCert = data
    ? myCerts.find(
        (c) =>
          (data.assessment.course_id && c.course_id === data.assessment.course_id) ||
          c.assessment_id === data.assessment.id,
      ) ?? null
    : null;

  // Auto-ensure certificate is issued if user passed a course assessment
  useEffect(() => {
    if (!data || !userId || !isCourseAssessment || !isPassed || issuedCert) return;
    if (autoIssueTriedRef.current) return;
    autoIssueTriedRef.current = true;

    setIssuingCert(true);
    void certificateService
      .issueCourseAssessmentCertificate(data.attempt.id)
      .then(async () => {
        await qc.invalidateQueries({ queryKey: ["my-certificates", userId] });
        await qc.invalidateQueries({ queryKey: ["portfolio", userId] });
        await qc.invalidateQueries({ queryKey: ["courses-catalog", userId] });
      })
      .catch((err) => {
        setCertError(err instanceof Error ? err.message : t("status.errorGeneric"));
      })
      .finally(() => {
        setIssuingCert(false);
      });
  }, [data, userId, isCourseAssessment, isPassed, issuedCert, qc, t]);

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
  const courseTitle =
    (language === "id" ? assessment.course_title_id : assessment.course_title_en) ||
    assessmentTitle;
  const summary = language === "id" ? result.result_summary_id : result.result_summary_en;

  const careerRecs = result.career_recommendations.filter((r) => !r.startsWith("Course:"));
  const learningRecs = result.career_recommendations
    .filter((r) => r.startsWith("Course:"))
    .map((r) => r.replace(/^Course:\s*/, ""));

  const handleManualIssueRetry = async () => {
    setCertError(null);
    setIssuingCert(true);
    try {
      await certificateService.issueCourseAssessmentCertificate(attempt.id);
      await qc.invalidateQueries({ queryKey: ["my-certificates", userId] });
      await qc.invalidateQueries({ queryKey: ["portfolio", userId] });
      await qc.invalidateQueries({ queryKey: ["courses-catalog", userId] });
      setCertModalOpen(true);
    } catch (err) {
      setCertError(err instanceof Error ? err.message : t("status.errorGeneric"));
    } finally {
      setIssuingCert(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={
          isCourseAssessment ? t("assessment.tabCourseBadge") : t("assessment.tabBasicBadge")
        }
        title={assessmentTitle}
        description={summary}
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to={`/dashboard/assessment?tab=${isCourseAssessment ? "course" : "basic"}`}>
              <ArrowLeft className="h-4 w-4" />
              {t("assessment.backToList")}
            </Link>
          </Button>
        }
      />

      <div className="container space-y-6 py-8">
        {/* Top Score & Skill Breakdown */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="bg-brand-navy text-white lg:col-span-4">
            <CardContent className="flex h-full flex-col justify-between p-6">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="border-white/20 bg-white/10 text-teal-200">
                    {isCourseAssessment
                      ? t("assessment.typeCourseLabel")
                      : t(`assessment.categories.${assessment.category}`, {
                          defaultValue: assessment.category,
                        })}
                  </Badge>
                  {isCourseAssessment && (
                    <Badge variant={isPassed ? "teal" : "destructive"}>
                      {isPassed ? t("assessment.passedBadge") : t("assessment.failedBadge")}
                    </Badge>
                  )}
                </div>
                <p className="mt-4 text-xs uppercase tracking-wider text-slate-300">
                  {t("assessment.resultScoreLabel")}
                </p>
                <p
                  className={`mt-1 text-5xl font-extrabold ${
                    isCourseAssessment && !isPassed ? "text-amber-300" : "text-teal-300"
                  }`}
                >
                  {attempt.total_score}%
                </p>
                {isCourseAssessment && (
                  <p className="mt-2 text-xs text-slate-300">
                    {t("assessment.passingGradeShort", { score: passingScore })}
                  </p>
                )}
              </div>
              <p className="mt-6 text-xs text-slate-300">
                {attempt.completed_at
                  ? new Date(attempt.completed_at).toLocaleString(
                      language === "id" ? "id-ID" : "en-US",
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

        {/* COURSE ASSESSMENT OUTCOME: PASS (CERTIFIED) vs FAIL (RETAKE) */}
        {isCourseAssessment && isPassed && (
          <Card className="overflow-hidden border-2 border-brand-teal/50 bg-gradient-to-r from-brand-navy to-slate-900 text-white shadow-card">
            <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-teal/20 text-teal-300">
                  <Award className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold">
                      {t("certificates.coursePassedCongratsTitle")}
                    </h3>
                    <Badge variant="teal">
                      <ShieldCheck className="h-3 w-3" />
                      QR Verified
                    </Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {issuedCert
                      ? `${courseTitle} · ${issuedCert.certificate_number} · ${issuedCert.verification_code}`
                      : t("certificates.coursePassedCongratsDesc", {
                          score: attempt.total_score,
                          passing: passingScore,
                        })}
                  </p>
                  {certError && <p className="text-xs font-medium text-red-300">{certError}</p>}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                {issuedCert ? (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="teal"
                      onClick={() => setCertModalOpen(true)}
                    >
                      <Award className="h-4 w-4" />
                      {t("certificates.viewDownloadButton")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-white/25 bg-white/10 text-white hover:bg-white/20"
                      asChild
                    >
                      <Link
                        to={`/verify/${encodeURIComponent(issuedCert.verification_code)}`}
                        target="_blank"
                      >
                        <ExternalLink className="h-4 w-4" />
                        {t("certificates.verifyBadgeButton")}
                      </Link>
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="teal"
                    disabled={issuingCert}
                    onClick={() => void handleManualIssueRetry()}
                  >
                    {issuingCert ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Award className="h-4 w-4" />
                    )}
                    {t("certificates.viewDownloadButton")}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {isCourseAssessment && !isPassed && (
          <Card className="border-2 border-amber-300 bg-amber-50/70 shadow-card">
            <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold text-amber-950">
                    {t("assessment.courseFailedTitle")}
                  </h3>
                  <p className="text-xs leading-relaxed text-amber-900">
                    {t("assessment.courseFailedDesc", {
                      score: attempt.total_score,
                      passing: passingScore,
                    })}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                {assessment.course_id && (
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/dashboard/courses/${assessment.course_id}`}>
                      <BookOpen className="h-4 w-4" />
                      {t("assessment.reviewMaterialButton")}
                    </Link>
                  </Button>
                )}
                <Button variant="navy" size="sm" asChild>
                  <Link to={`/dashboard/assessment/${assessment.id}`}>
                    <RotateCcw className="h-4 w-4" />
                    {t("assessment.retakeButton")}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* BASIC ASSESSMENT NOTICE: NO CERTIFICATE, DIRECT TO LEARNING CENTER */}
        {!isCourseAssessment && (
          <Card className="border-brand-blue/30 bg-brand-blue/5">
            <CardContent className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-blue" />
                <div>
                  <p className="text-sm font-bold text-brand-navy">
                    {t("assessment.basicResultNoCertTitle")}
                  </p>
                  <p className="mt-0.5 text-xs text-brand-muted">
                    {t("assessment.basicResultNoCertDesc")}
                  </p>
                </div>
              </div>
              <Button variant="navy" size="sm" asChild className="shrink-0">
                <Link to="/dashboard/learning">
                  <GraduationCap className="h-4 w-4" />
                  {t("assessment.nextStepLearning")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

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

      {issuedCert && (
        <DigitalCertificateModal
          open={certModalOpen}
          onOpenChange={setCertModalOpen}
          certificate={{
            certificate_number: issuedCert.certificate_number,
            verification_code: issuedCert.verification_code,
            issued_at: issuedCert.issued_at,
            holder_name: profile?.full_name || "MyCareer Journey Member",
            course_title_id: assessment.course_title_id || assessment.title_id,
            course_title_en: assessment.course_title_en || assessment.title_en,
            issued_by: issuedCert.issued_by,
            status: issuedCert.status,
            source_type: "course",
            score_percentage: issuedCert.score_percentage ?? attempt.total_score,
          }}
        />
      )}
    </div>
  );
}
