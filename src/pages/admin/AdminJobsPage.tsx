import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Briefcase, CheckCircle2, FolderKanban, Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminJobsModeration, useAdminMutations } from "@/hooks/useAdmin";
import type { AdminCompanyProjectItem, AdminJobModerationItem } from "@/services/admin.service";
import { useLanguage } from "@/hooks/useLanguage";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export default function AdminJobsPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useAdminJobsModeration();
  const { moderateJob, moderateCompanyProject } = useAdminMutations(userId ?? undefined);

  const [tab, setTab] = useState<"jobs" | "projects">("jobs");
  const [statusFilter, setStatusFilter] = useState("all");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [selectedJob, setSelectedJob] = useState<AdminJobModerationItem | null>(null);
  const [jobForm, setJobForm] = useState({
    moderationStatus: "approved" as "pending" | "approved" | "rejected",
    notes: "",
  });

  const [selectedProj, setSelectedProj] = useState<AdminCompanyProjectItem | null>(null);
  const [projForm, setProjForm] = useState({
    approvalStatus: "approved" as "pending" | "approved" | "rejected",
    notes: "",
  });

  const jobs = data?.jobs ?? [];
  const companyProjects = data?.companyProjects ?? [];

  const filteredJobs = useMemo(() => {
    if (statusFilter === "all") return jobs;
    return jobs.filter((j) => j.moderation_status === statusFilter);
  }, [jobs, statusFilter]);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => void refetch()}
      />
    );
  }

  const handleModerateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    setBanner(null);
    try {
      await moderateJob.mutateAsync({
        jobId: selectedJob.id,
        moderationStatus: jobForm.moderationStatus,
        notes: jobForm.notes || null,
      });
      setSelectedJob(null);
      setBanner({ type: "success", text: t("admin.jobModerationUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleModerateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProj) return;
    setBanner(null);
    try {
      await moderateCompanyProject.mutateAsync({
        projectId: selectedProj.id,
        approvalStatus: projForm.approvalStatus,
        notes: projForm.notes || null,
      });
      setSelectedProj(null);
      setBanner({ type: "success", text: t("admin.projectModerationUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.jobsTitle")}
        description={t("admin.jobsSubtitle")}
      />

      <div className="container space-y-5 pb-8">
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

        <div className="flex flex-wrap gap-2">
          <Button
            variant={tab === "jobs" ? "navy" : "outline"}
            size="sm"
            onClick={() => setTab("jobs")}
          >
            <Briefcase className="h-4 w-4" />
            {t("admin.tabJobModeration")} ({jobs.length})
          </Button>
          <Button
            variant={tab === "projects" ? "navy" : "outline"}
            size="sm"
            onClick={() => setTab("projects")}
          >
            <FolderKanban className="h-4 w-4" />
            {t("admin.tabCompanyProjects")} ({companyProjects.length})
          </Button>
        </div>

        {tab === "jobs" ? (
          <>
            <div className="flex flex-wrap gap-2">
              {(["all", "pending", "approved", "rejected"] as const).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={statusFilter === st ? "teal" : "outline"}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === "all" ? t("company.allStatusesFilter") : t(`company.moderation.${st}`)}
                </Button>
              ))}
            </div>

            {filteredJobs.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-brand-muted">
                  {t("admin.noJobsToModerate")}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredJobs.map((job) => (
                  <Card key={job.id}>
                    <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-brand-navy">{job.title}</h3>
                          <Badge
                            variant={
                              job.moderation_status === "approved"
                                ? "teal"
                                : job.moderation_status === "rejected"
                                  ? "destructive"
                                  : "warning"
                            }
                          >
                            {t(`company.moderation.${job.moderation_status}`)}
                          </Badge>
                          <Badge variant="outline">{job.company_name}</Badge>
                          <Badge variant={job.company_status === "verified" ? "teal" : "warning"}>
                            {t(`company.verificationStatus.${job.company_status}`)}
                          </Badge>
                        </div>
                        <p className="text-xs text-brand-muted">
                          {t(`careerCenter.employmentType.${job.employment_type}`)} ·{" "}
                          {t(`careerCenter.workMode.${job.work_mode}`)} · {job.location || "—"} ·
                          Level {job.recommended_min_level}+
                        </p>
                        <p className="line-clamp-2 text-xs text-brand-ink">{job.description}</p>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedJob(job);
                          setJobForm({
                            moderationStatus:
                              job.moderation_status === "pending"
                                ? "approved"
                                : job.moderation_status,
                            notes: job.moderation_notes ?? "",
                          });
                        }}
                      >
                        <ShieldCheck className="h-4 w-4" />
                        {t("admin.moderateAction")}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4">
            {companyProjects.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-brand-muted">
                  {t("admin.noCompanyProjects")}
                </CardContent>
              </Card>
            ) : (
              companyProjects.map((proj) => (
                <Card key={proj.id}>
                  <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-brand-navy">
                          {language === "id" ? proj.title_id : proj.title_en}
                        </h3>
                        <Badge
                          variant={
                            proj.approval_status === "approved"
                              ? "teal"
                              : proj.approval_status === "rejected"
                                ? "destructive"
                                : "warning"
                          }
                        >
                          {t(`company.moderation.${proj.approval_status}`)}
                        </Badge>
                        <Badge variant="outline">{proj.company_name}</Badge>
                        <Badge variant="purple">{proj.category}</Badge>
                      </div>
                      <p className="line-clamp-2 text-xs text-brand-ink">
                        {language === "id" ? proj.description_id : proj.description_en}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedProj(proj);
                        setProjForm({
                          approvalStatus:
                            proj.approval_status === "pending" ? "approved" : proj.approval_status,
                          notes: proj.review_notes ?? "",
                        });
                      }}
                    >
                      <ShieldCheck className="h-4 w-4" />
                      {t("admin.moderateAction")}
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      {/* Moderate Job Dialog */}
      <Dialog open={Boolean(selectedJob)} onOpenChange={(o) => !o && setSelectedJob(null)}>
        <DialogContent>
          <DialogTitle>{selectedJob?.title}</DialogTitle>
          <DialogDescription>{selectedJob?.company_name}</DialogDescription>

          <form onSubmit={handleModerateJob} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.moderationDecisionLabel")}</Label>
              <select
                value={jobForm.moderationStatus}
                onChange={(e) =>
                  setJobForm({
                    ...jobForm,
                    moderationStatus: e.target.value as typeof jobForm.moderationStatus,
                  })
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="approved">{t("company.moderation.approved")}</option>
                <option value="pending">{t("company.moderation.pending")}</option>
                <option value="rejected">{t("company.moderation.rejected")}</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("company.adminNotesLabel")}</Label>
              <Textarea
                rows={3}
                value={jobForm.notes}
                onChange={(e) => setJobForm({ ...jobForm, notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSelectedJob(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={moderateJob.isPending}>
                {moderateJob.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Moderate Company Project Dialog */}
      <Dialog open={Boolean(selectedProj)} onOpenChange={(o) => !o && setSelectedProj(null)}>
        <DialogContent>
          <DialogTitle>
            {selectedProj ? (language === "id" ? selectedProj.title_id : selectedProj.title_en) : ""}
          </DialogTitle>
          <DialogDescription>{selectedProj?.company_name}</DialogDescription>

          <form onSubmit={handleModerateProject} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.moderationDecisionLabel")}</Label>
              <select
                value={projForm.approvalStatus}
                onChange={(e) =>
                  setProjForm({
                    ...projForm,
                    approvalStatus: e.target.value as typeof projForm.approvalStatus,
                  })
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="approved">{t("company.moderation.approved")}</option>
                <option value="pending">{t("company.moderation.pending")}</option>
                <option value="rejected">{t("company.moderation.rejected")}</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("company.adminNotesLabel")}</Label>
              <Textarea
                rows={3}
                value={projForm.notes}
                onChange={(e) => setProjForm({ ...projForm, notes: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSelectedProj(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={moderateCompanyProject.isPending}>
                {moderateCompanyProject.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
