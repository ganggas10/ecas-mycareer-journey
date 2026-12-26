import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  FileText,
  FlaskConical,
  ListChecks,
  Loader2,
  Lock,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAddApprovedSubmissionToPortfolio, useProjectDetail } from "@/hooks/useProjects";
import { parseSubmissionFiles, projectService } from "@/services/project.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { ReviewStatusBadge } from "@/components/projects/ReviewStatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useProjectDetail(projectId, userId ?? undefined);
  const addToPortfolioMutation = useAddApprovedSubmissionToPortfolio(userId ?? undefined);

  const [openingPath, setOpeningPath] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [addedPortfolioId, setAddedPortfolioId] = useState<string | null>(null);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }
  if (!data) {
    return <ErrorState message={t("projects.notFoundError")} />;
  }

  const { project, instructionsList, submissions, latestSubmission } = data;
  const isId = i18n.language === "id";
  const lang: "id" | "en" = isId ? "id" : "en";
  const title = isId ? project.title_id : project.title_en;
  const description = isId ? project.description_id : project.description_en;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(isId ? "id-ID" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const handleOpenPrivateFile = async (objectPath: string) => {
    setFileError(null);
    setOpeningPath(objectPath);
    try {
      const signedUrl = await projectService.createSignedFileUrl(objectPath);
      window.open(signedUrl, "_blank", "noopener,noreferrer");
    } catch {
      setFileError(t("projects.fileAccessError"));
    } finally {
      setOpeningPath(null);
    }
  };

  const handleAddToPortfolio = async (submissionId: string) => {
    const submission = submissions.find((s) => s.id === submissionId);
    if (!submission) return;
    await addToPortfolioMutation.mutateAsync({
      project,
      submission,
      lang,
    });
    setAddedPortfolioId(submissionId);
  };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/dashboard/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-muted hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("projects.backToProjects")}
        </Link>
      </div>

      <PageHeader
        eyebrow={t("projects.eyebrow")}
        title={title}
        description={description}
        actions={
          <Button asChild>
            <Link to={`/dashboard/projects/${project.id}/submit`}>
              {t("projects.openSubmission")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      {/* Project Meta Badges */}
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={project.project_type === "simulation" ? "purple" : "navy"}>
          <FlaskConical className="h-3 w-3" />
          {t(`projects.type.${project.project_type}`)}
        </Badge>
        <Badge variant="outline">
          {t(`learning.categories.${project.category}`, { defaultValue: project.category })}
        </Badge>
        <Badge variant="outline">
          {t(`learning.difficulty.${project.difficulty}`, { defaultValue: project.difficulty })}
        </Badge>
        <ReviewStatusBadge status={latestSubmission?.status} />
      </div>

      {/* Instructions Card */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <ListChecks className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">{t("projects.instructionsTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {instructionsList.length === 0 ? (
            <p className="text-sm text-brand-muted">{t("projects.noInstructions")}</p>
          ) : (
            <ol className="space-y-3">
              {instructionsList.map((step, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 rounded-xl border border-border/70 bg-slate-50/70 p-3.5 text-sm text-brand-ink"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      {fileError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {fileError}
        </div>
      )}

      {/* Submission History & Reviewer Feedback */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-lg">{t("projects.historyTitle")}</CardTitle>
          <Button asChild size="sm" variant="outline">
            <Link to={`/dashboard/projects/${project.id}/submit`}>
              {t("projects.openSubmission")}
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {submissions.length === 0 ? (
            <p className="text-sm text-brand-muted">{t("projects.noSubmissionsYet")}</p>
          ) : (
            submissions.map((sub) => {
              const attachedFiles = parseSubmissionFiles(sub.file_urls);
              const isApproved = sub.status === "approved";

              return (
                <div
                  key={sub.id}
                  className="space-y-4 rounded-2xl border border-border bg-slate-50/50 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <ReviewStatusBadge status={sub.status} />
                      <span className="text-xs text-brand-muted">
                        {t("projects.submittedAt", { date: formatDate(sub.submitted_at) })}
                      </span>
                    </div>
                    {sub.score !== null && (
                      <Badge variant="teal">
                        {t("projects.scoreLabel")}: {sub.score}/100
                      </Badge>
                    )}
                  </div>

                  <p className="whitespace-pre-line text-sm text-brand-ink">
                    {sub.submission_text}
                  </p>

                  {sub.external_url && (
                    <div>
                      <a
                        href={sub.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {sub.external_url}
                      </a>
                    </div>
                  )}

                  {attachedFiles.length > 0 && (
                    <div className="space-y-2">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-muted">
                        <Lock className="h-3.5 w-3.5" />
                        {t("projects.attachedFilesLabel")}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {attachedFiles.map((file) => (
                          <Button
                            key={file.path}
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={openingPath === file.path}
                            onClick={() => handleOpenPrivateFile(file.path)}
                          >
                            {openingPath === file.path ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <FileText className="h-3.5 w-3.5 text-primary" />
                            )}
                            <span className="max-w-[200px] truncate">{file.name}</span>
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {sub.feedback && (
                    <div className="rounded-xl border border-blue-200 bg-white p-3.5 text-sm">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-navy">
                        <MessageSquare className="h-3.5 w-3.5 text-primary" />
                        {t("projects.feedbackLabel")}
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm text-brand-ink">
                        {sub.feedback}
                      </p>
                      {sub.reviewed_at && (
                        <p className="mt-1 text-xs text-brand-muted">
                          {t("projects.reviewedAt", { date: formatDate(sub.reviewed_at) })}
                        </p>
                      )}
                    </div>
                  )}

                  {isApproved && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5">
                      {addedPortfolioId === sub.id ? (
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-800">
                            <CheckCircle2 className="h-4 w-4" />
                            {t("projects.addedToPortfolioSuccess")}
                          </span>
                          <Button asChild size="sm" variant="outline">
                            <Link to="/dashboard/portfolio">{t("projects.openPortfolioLink")}</Link>
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          disabled={addToPortfolioMutation.isPending}
                          onClick={() => handleAddToPortfolio(sub.id)}
                        >
                          {addToPortfolioMutation.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              {t("projects.addingToPortfolio")}
                            </>
                          ) : (
                            <>
                              <Briefcase className="h-4 w-4" />
                              {t("projects.addToPortfolioButton")}
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
