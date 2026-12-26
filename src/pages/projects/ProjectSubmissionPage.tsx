import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ListChecks, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProjectDetail } from "@/hooks/useProjects";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { ReviewStatusBadge } from "@/components/projects/ReviewStatusBadge";
import { ProjectSubmissionForm } from "@/components/projects/ProjectSubmissionForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ProjectSubmissionPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useProjectDetail(projectId, userId ?? undefined);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }
  if (!data || !userId) {
    return <ErrorState message={t("projects.notFoundError")} />;
  }

  const { project, instructionsList, latestSubmission } = data;
  const isId = i18n.language === "id";
  const title = isId ? project.title_id : project.title_en;
  const description = isId ? project.description_id : project.description_en;

  const isLocked =
    latestSubmission?.status === "under_review" || latestSubmission?.status === "approved";
  const editableSubmission =
    latestSubmission &&
    (latestSubmission.status === "submitted" || latestSubmission.status === "revision_required")
      ? latestSubmission
      : null;

  return (
    <div className="space-y-6">
      <div>
        <Link
          to={`/dashboard/projects/${project.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-muted hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("projects.backToBrief")}
        </Link>
      </div>

      <PageHeader
        eyebrow={t("projects.eyebrow")}
        title={
          editableSubmission
            ? t("projects.resubmitSectionTitle")
            : t("projects.submissionSectionTitle")
        }
        description={title}
        actions={<ReviewStatusBadge status={latestSubmission?.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              {editableSubmission
                ? t("projects.resubmitSectionTitle")
                : t("projects.submissionSectionTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLocked ? (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">{t("projects.lockedNotice")}</p>
                  <Link
                    to={`/dashboard/projects/${project.id}`}
                    className="mt-2 inline-block text-xs font-semibold text-primary underline"
                  >
                    {t("projects.backToBrief")}
                  </Link>
                </div>
              </div>
            ) : (
              <ProjectSubmissionForm
                key={editableSubmission?.id ?? "new"}
                userId={userId}
                projectId={project.id}
                editableSubmission={editableSubmission}
              />
            )}
          </CardContent>
        </Card>

        {/* Quick Reference Card */}
        <Card className="h-fit">
          <CardHeader className="flex flex-row items-center gap-2">
            <ListChecks className="h-5 w-5 text-brand-teal" />
            <CardTitle className="text-base">{t("projects.instructionsTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-brand-muted">{description}</p>
            {instructionsList.length > 0 && (
              <ol className="space-y-2 text-xs text-brand-ink">
                {instructionsList.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-bold text-primary">{idx + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
