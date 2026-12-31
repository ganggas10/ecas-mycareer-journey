import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Briefcase,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCompanyJobs, useCompanyMutations, useMyCompany } from "@/hooks/useCompany";
import { useCareerPaths } from "@/hooks/useRoadmap";
import { useLanguage } from "@/hooks/useLanguage";
import { parseJsonStringList, type JobPostingRow } from "@/services/company.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils";

const EMPLOYMENT_TYPES: JobPostingRow["employment_type"][] = [
  "full_time",
  "part_time",
  "internship",
  "freelance",
  "contract",
];
const WORK_MODES: JobPostingRow["work_mode"][] = ["onsite", "hybrid", "remote"];

export default function CompanyJobsPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { userId } = useAuth();
  const { data: company, isLoading: compLoading } = useMyCompany(userId ?? undefined);
  const { data: jobs = [], isLoading: jobsLoading, error, refetch } = useCompanyJobs(company?.id);
  const { data: careerPaths = [] } = useCareerPaths();
  const { saveJob, deleteJob } = useCompanyMutations(userId ?? undefined, company?.id);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobPostingRow | null>(null);
  const [deletingJobId, setDeletingJobId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [form, setForm] = useState({
    title: "",
    career_path_id: "",
    category: "technology",
    description: "",
    requirementsText: "",
    responsibilitiesText: "",
    skillsText: "",
    min_education: "",
    experience_required: "",
    employment_type: "internship" as JobPostingRow["employment_type"],
    work_mode: "hybrid" as JobPostingRow["work_mode"],
    location: "",
    salary_min: "",
    salary_max: "",
    recommended_min_level: 4,
    beginner_friendly: true,
    status: "open" as JobPostingRow["status"],
    application_deadline: "",
  });

  if (compLoading || jobsLoading) return <LoadingSpinner />;
  if (error || !company) {
    return (
      <div className="container py-10">
        <ErrorState
          message={error instanceof Error ? error.message : t("status.errorGeneric")}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const openCreate = () => {
    setEditingJob(null);
    setForm({
      title: "",
      career_path_id: "",
      category: "technology",
      description: "",
      requirementsText: "",
      responsibilitiesText: "",
      skillsText: "",
      min_education: "",
      experience_required: "",
      employment_type: "internship",
      work_mode: "hybrid",
      location: company.location || "",
      salary_min: "",
      salary_max: "",
      recommended_min_level: 4,
      beginner_friendly: true,
      status: "open",
      application_deadline: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (job: JobPostingRow) => {
    setEditingJob(job);
    setForm({
      title: job.title,
      career_path_id: job.career_path_id ?? "",
      category: job.category || "technology",
      description: job.description,
      requirementsText: parseJsonStringList(job.requirements).join("\n"),
      responsibilitiesText: parseJsonStringList(job.responsibilities).join("\n"),
      skillsText: parseJsonStringList(job.skills).join(", "),
      min_education: job.min_education || "",
      experience_required: job.experience_required || "",
      employment_type: job.employment_type,
      work_mode: job.work_mode,
      location: job.location,
      salary_min: job.salary_min != null ? String(job.salary_min) : "",
      salary_max: job.salary_max != null ? String(job.salary_max) : "",
      recommended_min_level: job.recommended_min_level,
      beginner_friendly: job.beginner_friendly,
      status: job.status,
      application_deadline: job.application_deadline ?? "",
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await saveJob.mutateAsync({
        id: editingJob?.id,
        career_path_id: form.career_path_id || null,
        category: form.category,
        title: form.title,
        description: form.description,
        requirements: form.requirementsText.split("\n").map((s) => s.trim()).filter(Boolean),
        responsibilities: form.responsibilitiesText.split("\n").map((s) => s.trim()).filter(Boolean),
        skills: form.skillsText.split(",").map((s) => s.trim()).filter(Boolean),
        min_education: form.min_education,
        experience_required: form.experience_required,
        employment_type: form.employment_type,
        work_mode: form.work_mode,
        location: form.location,
        salary_min: form.salary_min ? Number(form.salary_min) : null,
        salary_max: form.salary_max ? Number(form.salary_max) : null,
        recommended_min_level: Number(form.recommended_min_level),
        beginner_friendly: form.beginner_friendly,
        status: form.status,
        application_deadline: form.application_deadline || null,
        expires_at: form.application_deadline ? new Date(form.application_deadline).toISOString() : null,
      });
      setDialogOpen(false);
      setBanner({ type: "success", text: t("company.jobSaved") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const locale = language === "id" ? "id-ID" : "en-US";

  return (
    <div>
      <PageHeader
        eyebrow={t("company.eyebrow")}
        title={t("company.jobsTitle")}
        description={t("company.jobsSubtitle")}
        actions={
          <Button variant="teal" size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t("company.newJob")}
          </Button>
        }
      />

      <div className="container space-y-5 py-8">
        {company.verification_status !== "verified" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            {t("company.unverifiedJobsHint")}
          </div>
        )}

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

        {jobs.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Briefcase className="mx-auto h-10 w-10 text-brand-muted" />
              <p className="mt-3 text-sm font-semibold text-brand-ink">{t("company.noJobsYet")}</p>
              <Button variant="teal" size="sm" className="mt-4" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                {t("company.newJob")}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => {
              const skills = parseJsonStringList(job.skills);
              return (
                <Card key={job.id}>
                  <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                    <div className="space-y-2">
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
                        <Badge variant={job.status === "open" ? "navy" : "outline"}>
                          {t(`company.jobStatus.${job.status}`)}
                        </Badge>
                        {job.beginner_friendly && (
                          <Badge variant="purple">Level {job.recommended_min_level}+</Badge>
                        )}
                      </div>

                      <p className="flex flex-wrap items-center gap-3 text-xs text-brand-muted">
                        <span>{t(`careerCenter.employmentType.${job.employment_type}`)}</span>
                        <span>·</span>
                        <span>{t(`careerCenter.workMode.${job.work_mode}`)}</span>
                        {job.location && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {job.location}
                            </span>
                          </>
                        )}
                        {(job.salary_min != null || job.salary_max != null) && (
                          <>
                            <span>·</span>
                            <span className="font-semibold text-brand-ink">
                              {job.salary_min != null
                                ? formatCurrency(job.salary_min, job.currency, locale)
                                : "—"}
                              {job.salary_max != null
                                ? ` – ${formatCurrency(job.salary_max, job.currency, locale)}`
                                : ""}
                            </span>
                          </>
                        )}
                      </p>

                      {skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {skills.map((s) => (
                            <Badge key={s} variant="outline">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      )}

                      {job.moderation_notes && (
                        <p className="text-xs text-amber-800">
                          {t("company.adminNotesLabel")}: {job.moderation_notes}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEdit(job)}>
                        <Pencil className="h-3.5 w-3.5" />
                        {t("company.editJob")}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => setDeletingJobId(job.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Create/Edit Job Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogTitle>{editingJob ? t("company.editJob") : t("company.newJob")}</DialogTitle>
          <DialogDescription>{t("company.jobDialogDesc")}</DialogDescription>

          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.title")} *</Label>
                <Input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={t("company.jobPlaceholders.title")}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.careerPath")}</Label>
                <select
                  value={form.career_path_id}
                  onChange={(e) => setForm({ ...form, career_path_id: e.target.value })}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="">{t("company.jobFields.anyCareerPath")}</option>
                  {careerPaths.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {language === "id" ? cp.title_id : cp.title_en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.employmentType")}</Label>
                <select
                  value={form.employment_type}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      employment_type: e.target.value as JobPostingRow["employment_type"],
                    })
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {EMPLOYMENT_TYPES.map((et) => (
                    <option key={et} value={et}>
                      {t(`careerCenter.employmentType.${et}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.workMode")}</Label>
                <select
                  value={form.work_mode}
                  onChange={(e) =>
                    setForm({ ...form, work_mode: e.target.value as JobPostingRow["work_mode"] })
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {WORK_MODES.map((wm) => (
                    <option key={wm} value={wm}>
                      {t(`careerCenter.workMode.${wm}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.status")}</Label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as JobPostingRow["status"] })
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="open">{t("company.jobStatus.open")}</option>
                  <option value="draft">{t("company.jobStatus.draft")}</option>
                  <option value="closed">{t("company.jobStatus.closed")}</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("company.fields.location")}</Label>
                <Input
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="Jakarta / Remote"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.salaryMin")}</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.salary_min}
                  onChange={(e) => setForm({ ...form, salary_min: e.target.value })}
                  placeholder="3000000"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.salaryMax")}</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.salary_max}
                  onChange={(e) => setForm({ ...form, salary_max: e.target.value })}
                  placeholder="6000000"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("portfolio.projectCategoryLabel")}</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder="technology / design / marketing"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.minEducation")}</Label>
                <Input
                  value={form.min_education}
                  onChange={(e) => setForm({ ...form, min_education: e.target.value })}
                  placeholder="SMA/SMK / D3 / S1 / Bebas"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.experienceRequired")}</Label>
                <Input
                  value={form.experience_required}
                  onChange={(e) => setForm({ ...form, experience_required: e.target.value })}
                  placeholder="0-1 tahun / Fresh Graduate"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.skills")}</Label>
                <Input
                  value={form.skillsText}
                  onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                  placeholder="HTML, CSS, Figma, Copywriting"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.minLevel")}</Label>
                <select
                  value={form.recommended_min_level}
                  onChange={(e) =>
                    setForm({ ...form, recommended_min_level: Number(e.target.value) })
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((lvl) => (
                    <option key={lvl} value={lvl}>
                      LEVEL {lvl}+
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.deadline")}</Label>
                <Input
                  type="date"
                  value={form.application_deadline}
                  onChange={(e) => setForm({ ...form, application_deadline: e.target.value })}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm text-brand-ink">
              <input
                type="checkbox"
                checked={form.beginner_friendly}
                onChange={(e) => setForm({ ...form, beginner_friendly: e.target.checked })}
                className="h-4 w-4 rounded border-input"
              />
              <span>{t("company.jobFields.beginnerFriendly")}</span>
            </label>

            <div className="space-y-1.5">
              <Label>{t("company.jobFields.description")} *</Label>
              <Textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.responsibilities")}</Label>
                <Textarea
                  rows={3}
                  value={form.responsibilitiesText}
                  onChange={(e) => setForm({ ...form, responsibilitiesText: e.target.value })}
                  placeholder={t("company.jobPlaceholders.onePerLine")}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.jobFields.requirements")}</Label>
                <Textarea
                  rows={3}
                  value={form.requirementsText}
                  onChange={(e) => setForm({ ...form, requirementsText: e.target.value })}
                  placeholder={t("company.jobPlaceholders.onePerLine")}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={saveJob.isPending}>
                {saveJob.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingJobId)}
        onOpenChange={(open) => !open && setDeletingJobId(null)}
        title={t("company.deleteJobTitle")}
        description={t("company.deleteJobDesc")}
        destructive
        loading={deleteJob.isPending}
        onConfirm={() => {
          if (!deletingJobId) return;
          void deleteJob.mutateAsync(deletingJobId).then(() => setDeletingJobId(null));
        }}
      />
    </div>
  );
}
