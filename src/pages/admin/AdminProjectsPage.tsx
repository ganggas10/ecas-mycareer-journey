import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminMutations, useAdminProjects } from "@/hooks/useAdmin";
import type { AdminSubmissionReviewItem, ProjectRow } from "@/services/admin.service";
import {
  parseInstructions,
  parseSubmissionFiles,
  projectService,
} from "@/services/project.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ReviewStatusBadge } from "@/components/projects/ReviewStatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const CATEGORIES = ["technology", "design", "marketing", "communication", "business", "finance", "data"];

export default function AdminProjectsPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useAdminProjects();
  const { saveProject, deleteProject, reviewSubmission } = useAdminMutations(userId ?? undefined);

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") === "projects" ? "projects" : "reviews";
  const [tab, setTab] = useState<"reviews" | "projects">(initialTab);

  useEffect(() => {
    const param = searchParams.get("tab");
    if (param === "projects" || param === "reviews") {
      setTab(param);
    }
  }, [searchParams]);

  const handleTabChange = (next: "reviews" | "projects") => {
    setTab(next);
    setSearchParams({ tab: next }, { replace: true });
  };
  const [statusFilter, setStatusFilter] = useState("all");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [openingFile, setOpeningFile] = useState<string | null>(null);

  // Project CRUD modal
  const [projectDialogOpen, setProjectDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectRow | null>(null);
  const [projectForm, setProjectForm] = useState({
    title_id: "",
    title_en: "",
    description_id: "",
    description_en: "",
    category: "technology",
    difficulty: "beginner",
    project_type: "simulation" as "simulation" | "real_world",
    instructionsText: "",
    is_published: true,
  });
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null);

  // Submission review modal
  const [reviewing, setReviewing] = useState<AdminSubmissionReviewItem | null>(null);
  const [reviewForm, setReviewForm] = useState({
    status: "approved" as "submitted" | "under_review" | "approved" | "revision_required",
    score: "",
    feedback: "",
  });

  const projects = data?.projects ?? [];
  const submissions = data?.submissions ?? [];
  const isId = i18n.language === "id";

  const filteredSubmissions = useMemo(() => {
    if (statusFilter === "all") return submissions;
    return submissions.filter((s) => s.status === statusFilter);
  }, [submissions, statusFilter]);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }

  const openCreateProject = () => {
    setEditingProject(null);
    setProjectForm({
      title_id: "",
      title_en: "",
      description_id: "",
      description_en: "",
      category: "technology",
      difficulty: "beginner",
      project_type: "simulation",
      instructionsText: "",
      is_published: true,
    });
    setProjectDialogOpen(true);
  };

  const openEditProject = (p: ProjectRow) => {
    setEditingProject(p);
    setProjectForm({
      title_id: p.title_id,
      title_en: p.title_en,
      description_id: p.description_id,
      description_en: p.description_en,
      category: p.category,
      difficulty: p.difficulty,
      project_type: p.project_type,
      instructionsText: parseInstructions(p.instructions).join("\n"),
      is_published: p.is_published,
    });
    setProjectDialogOpen(true);
  };

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectForm.title_id.trim() || !projectForm.title_en.trim()) return;
    setBanner(null);
    const instructions = projectForm.instructionsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    await saveProject.mutateAsync({
      id: editingProject?.id,
      title_id: projectForm.title_id,
      title_en: projectForm.title_en,
      description_id: projectForm.description_id,
      description_en: projectForm.description_en,
      category: projectForm.category,
      difficulty: projectForm.difficulty,
      project_type: projectForm.project_type,
      instructions,
      is_published: projectForm.is_published,
    });
    setProjectDialogOpen(false);
    setBanner({ type: "success", text: t("admin.projectSaved") });
  };

  const openReviewModal = (sub: AdminSubmissionReviewItem) => {
    setReviewing(sub);
    setReviewForm({
      status: sub.status as "submitted" | "under_review" | "approved" | "revision_required",
      score: sub.score !== null ? String(sub.score) : "",
      feedback: sub.feedback ?? "",
    });
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewing) return;
    setBanner(null);
    const parsedScore =
      reviewForm.score.trim() === ""
        ? null
        : Math.max(0, Math.min(100, Number(reviewForm.score)));

    await reviewSubmission.mutateAsync({
      submissionId: reviewing.id,
      targetUserId: reviewing.user_id,
      projectTitleId: reviewing.project_title_id,
      projectTitleEn: reviewing.project_title_en,
      status: reviewForm.status,
      score: Number.isNaN(parsedScore) ? null : parsedScore,
      feedback: reviewForm.feedback || null,
    });
    setReviewing(null);
    setBanner({ type: "success", text: t("admin.reviewSaved") });
  };

  const handleOpenPrivateFile = async (path: string) => {
    setOpeningFile(path);
    try {
      const signed = await projectService.createSignedFileUrl(path);
      window.open(signed, "_blank", "noopener,noreferrer");
    } finally {
      setOpeningFile(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.projectsTitle")}
        description={t("admin.projectsSubtitle")}
        actions={
          <Button type="button" onClick={openCreateProject}>
            <Plus className="h-4 w-4" />
            {t("admin.newProject")}
          </Button>
        }
      />

      {banner && (
        <div
          className={
            banner.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800"
              : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          }
        >
          {banner.type === "success" && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={tab === "reviews" ? "default" : "outline"}
            onClick={() => handleTabChange("reviews")}
          >
            {t("admin.tabReviewSubmissions")} ({submissions.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === "projects" ? "default" : "outline"}
            onClick={() => handleTabChange("projects")}
          >
            {t("admin.tabManageProjects")} ({projects.length})
          </Button>
        </div>

        {tab === "reviews" && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-border bg-white px-3 text-xs text-brand-ink"
          >
            <option value="all">{t("admin.filterAllStatuses")}</option>
            <option value="submitted">{t("projects.status.submitted")}</option>
            <option value="under_review">{t("projects.status.under_review")}</option>
            <option value="revision_required">{t("projects.status.revision_required")}</option>
            <option value="approved">{t("projects.status.approved")}</option>
          </select>
        )}
      </div>

      {/* TAB 1: SUBMISSION REVIEWS */}
      {tab === "reviews" ? (
        <div className="space-y-4">
          {filteredSubmissions.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-brand-muted">
                {t("admin.noSubmissionsToReview")}
              </CardContent>
            </Card>
          ) : (
            filteredSubmissions.map((sub) => {
              const files = parseSubmissionFiles(sub.file_urls);
              return (
                <Card key={sub.id}>
                  <CardContent className="space-y-3 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <ReviewStatusBadge status={sub.status} />
                          <Badge variant={sub.project_type === "simulation" ? "purple" : "navy"}>
                            {t(`projects.type.${sub.project_type}`)}
                          </Badge>
                          {sub.score !== null && (
                            <Badge variant="teal">
                              {t("projects.scoreLabel")}: {sub.score}/100
                            </Badge>
                          )}
                        </div>
                        <p className="text-base font-bold text-brand-ink">
                          {isId ? sub.project_title_id : sub.project_title_en}
                        </p>
                        <p className="text-xs text-brand-muted">
                          {t("admin.studentLabel")}: <strong>{sub.user_name}</strong>
                          {sub.user_username ? ` (@${sub.user_username})` : ""} ·{" "}
                          {new Date(sub.submitted_at).toLocaleString(isId ? "id-ID" : "en-US")}
                        </p>
                      </div>

                      <Button type="button" size="sm" onClick={() => openReviewModal(sub)}>
                        <ClipboardCheck className="h-4 w-4" />
                        {t("admin.reviewModalTitle")}
                      </Button>
                    </div>

                    <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-brand-ink">
                      {sub.submission_text}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      {sub.external_url && (
                        <Button asChild size="sm" variant="outline">
                          <a href={sub.external_url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3.5 w-3.5" />
                            {sub.external_url}
                          </a>
                        </Button>
                      )}
                      {files.map((f) => (
                        <Button
                          key={f.path}
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={openingFile === f.path}
                          onClick={() => handleOpenPrivateFile(f.path)}
                        >
                          {openingFile === f.path ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FileText className="h-3.5 w-3.5 text-primary" />
                          )}
                          <span className="max-w-[180px] truncate">{f.name}</span>
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      ) : (
        /* TAB 2: PROJECTS CRUD */
        <div className="space-y-4">
          {projects.map((proj) => (
            <Card key={proj.id}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={proj.is_published ? "teal" : "warning"}>
                      {proj.is_published ? t("admin.publishedLabel") : t("admin.draftLabel")}
                    </Badge>
                    <Badge variant={proj.project_type === "simulation" ? "purple" : "navy"}>
                      {t(`projects.type.${proj.project_type}`)}
                    </Badge>
                    <Badge variant="outline">{proj.category}</Badge>
                    <Badge variant="outline">{proj.difficulty}</Badge>
                  </div>
                  <CardTitle className="text-base">
                    {isId ? proj.title_id : proj.title_en}
                  </CardTitle>
                  <p className="text-xs text-brand-muted">
                    {isId ? proj.description_id : proj.description_en}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button type="button" size="sm" variant="ghost" onClick={() => openEditProject(proj)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeletingProjectId(proj.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}

      {/* Project Create/Edit Modal */}
      <Dialog open={projectDialogOpen} onOpenChange={setProjectDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogTitle className="text-lg font-bold text-brand-navy">
            {editingProject ? t("admin.editProject") : t("admin.newProject")}
          </DialogTitle>
          <DialogDescription className="text-xs text-brand-muted">
            {t("admin.projectsSubtitle")}
          </DialogDescription>
          <form onSubmit={handleSaveProject} className="mt-4 space-y-3.5">
            <div className="space-y-1">
              <Label>{t("admin.titleIdLabel")}</Label>
              <Input
                required
                value={projectForm.title_id}
                onChange={(e) => setProjectForm((p) => ({ ...p, title_id: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.titleEnLabel")}</Label>
              <Input
                required
                value={projectForm.title_en}
                onChange={(e) => setProjectForm((p) => ({ ...p, title_en: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.descIdLabel")}</Label>
              <Textarea
                rows={2}
                value={projectForm.description_id}
                onChange={(e) => setProjectForm((p) => ({ ...p, description_id: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.descEnLabel")}</Label>
              <Textarea
                rows={2}
                value={projectForm.description_en}
                onChange={(e) => setProjectForm((p) => ({ ...p, description_en: e.target.value }))}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label>{t("portfolio.projectCategoryLabel")}</Label>
                <select
                  value={projectForm.category}
                  onChange={(e) => setProjectForm((p) => ({ ...p, category: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-border bg-white px-2.5 text-xs"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label>{t("learning.allDifficulties")}</Label>
                <select
                  value={projectForm.difficulty}
                  onChange={(e) => setProjectForm((p) => ({ ...p, difficulty: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-border bg-white px-2.5 text-xs"
                >
                  <option value="beginner">beginner</option>
                  <option value="intermediate">intermediate</option>
                  <option value="advanced">advanced</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>{t("admin.projectTypeLabel")}</Label>
                <select
                  value={projectForm.project_type}
                  onChange={(e) =>
                    setProjectForm((p) => ({
                      ...p,
                      project_type: e.target.value as "simulation" | "real_world",
                    }))
                  }
                  className="h-10 w-full rounded-lg border border-border bg-white px-2.5 text-xs"
                >
                  <option value="simulation">simulation</option>
                  <option value="real_world">real_world</option>
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label>{t("admin.instructionsLabel")}</Label>
              <Textarea
                rows={4}
                value={projectForm.instructionsText}
                onChange={(e) =>
                  setProjectForm((p) => ({ ...p, instructionsText: e.target.value }))
                }
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={projectForm.is_published}
                onChange={(e) =>
                  setProjectForm((p) => ({ ...p, is_published: e.target.checked }))
                }
              />
              {t("admin.publishedLabel")}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setProjectDialogOpen(false)}
              >
                {t("actions.cancel")}
              </Button>
              <Button type="submit" disabled={saveProject.isPending}>
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Submission Review Modal */}
      <Dialog
        open={Boolean(reviewing)}
        onOpenChange={(open) => {
          if (!open) setReviewing(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogTitle className="text-lg font-bold text-brand-navy">
            {t("admin.reviewModalTitle")}
          </DialogTitle>
          <DialogDescription className="text-xs text-brand-muted">
            {reviewing ? `${reviewing.user_name} — ${isId ? reviewing.project_title_id : reviewing.project_title_en}` : ""}
          </DialogDescription>
          <form onSubmit={handleSaveReview} className="mt-4 space-y-4">
            <div className="space-y-1">
              <Label>{t("admin.reviewStatusLabel")}</Label>
              <select
                value={reviewForm.status}
                onChange={(e) =>
                  setReviewForm((p) => ({
                    ...p,
                    status: e.target.value as
                      | "submitted"
                      | "under_review"
                      | "approved"
                      | "revision_required",
                  }))
                }
                className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
              >
                <option value="under_review">{t("projects.status.under_review")}</option>
                <option value="revision_required">{t("projects.status.revision_required")}</option>
                <option value="approved">{t("projects.status.approved")}</option>
                <option value="submitted">{t("projects.status.submitted")}</option>
              </select>
            </div>

            <div className="space-y-1">
              <Label>{t("admin.reviewScoreLabel")}</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={reviewForm.score}
                onChange={(e) => setReviewForm((p) => ({ ...p, score: e.target.value }))}
              />
            </div>

            <div className="space-y-1">
              <Label>{t("admin.reviewFeedbackLabel")}</Label>
              <Textarea
                rows={4}
                value={reviewForm.feedback}
                onChange={(e) => setReviewForm((p) => ({ ...p, feedback: e.target.value }))}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setReviewing(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" disabled={reviewSubmission.isPending}>
                {t("admin.saveReviewButton")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingProjectId)}
        onOpenChange={(open) => {
          if (!open) setDeletingProjectId(null);
        }}
        title={t("admin.deleteConfirmTitle")}
        description={t("admin.deleteConfirmDesc")}
        destructive
        loading={deleteProject.isPending}
        onConfirm={async () => {
          if (!deletingProjectId) return;
          await deleteProject.mutateAsync(deletingProjectId);
          setDeletingProjectId(null);
          setBanner({ type: "success", text: t("admin.itemDeleted") });
        }}
      />
    </div>
  );
}
