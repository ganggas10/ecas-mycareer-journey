import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminAssessments, useAdminCourses, useAdminMutations } from "@/hooks/useAdmin";
import type { AdminAssessmentWithQuestions } from "@/services/admin.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AdminCertificatesManager } from "@/components/admin/AdminCertificatesManager";

const ASSESSMENT_CATEGORIES = [
  "personality",
  "interest",
  "talent",
  "basic_skills",
  "digital_literacy",
  "career_aptitude",
  "entrepreneurship",
];

export default function AdminAssessmentsPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data: assessments = [], isLoading, error, refetch } = useAdminAssessments();
  const { data: coursesData } = useAdminCourses();
  const availableCourses = coursesData?.courses ?? [];
  const {
    saveAssessment,
    deleteAssessment,
    createQuestion,
    deleteQuestion,
    createOption,
    deleteOption,
  } = useAdminMutations(userId ?? undefined);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminAssessmentWithQuestions | null>(null);
  const [form, setForm] = useState({
    title_id: "",
    title_en: "",
    description_id: "",
    description_en: "",
    category: "personality",
    assessment_type: "basic" as "basic" | "course",
    course_id: "" as string,
    passing_score: 75,
    is_published: true,
  });

  const [questionDraft, setQuestionDraft] = useState({
    assessmentId: "",
    question_id: "",
    question_en: "",
    question_type: "single_choice",
  });
  const [optionDraft, setOptionDraft] = useState({
    questionId: "",
    option_id: "",
    option_en: "",
    score_value: 3,
    category: "analytical",
  });
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }

  const isId = i18n.language === "id";

  const openCreate = () => {
    setEditing(null);
    setForm({
      title_id: "",
      title_en: "",
      description_id: "",
      description_en: "",
      category: "personality",
      assessment_type: "basic",
      course_id: "",
      passing_score: 75,
      is_published: true,
    });
    setDialogOpen(true);
  };

  const openEdit = (a: AdminAssessmentWithQuestions) => {
    setEditing(a);
    setForm({
      title_id: a.title_id,
      title_en: a.title_en,
      description_id: a.description_id,
      description_en: a.description_en,
      category: a.category,
      assessment_type: a.assessment_type === "course" ? "course" : "basic",
      course_id: a.course_id ?? "",
      passing_score: Number(a.passing_score ?? 75),
      is_published: a.is_published,
    });
    setDialogOpen(true);
  };

  const handleSaveAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title_id.trim() || !form.title_en.trim()) return;
    if (form.assessment_type === "course" && !form.course_id) return;
    setBanner(null);
    await saveAssessment.mutateAsync({
      id: editing?.id,
      ...form,
      course_id: form.assessment_type === "course" ? form.course_id : null,
    });
    setDialogOpen(false);
    setBanner({ type: "success", text: t("admin.assessmentSaved") });
  };

  const handleAddQuestion = async (assessmentId: string, nextOrder: number) => {
    if (!questionDraft.question_id.trim() || !questionDraft.question_en.trim()) return;
    setBanner(null);
    await createQuestion.mutateAsync({
      assessment_id: assessmentId,
      question_id: questionDraft.question_id,
      question_en: questionDraft.question_en,
      question_type: questionDraft.question_type,
      display_order: nextOrder,
    });
    setQuestionDraft({
      assessmentId: "",
      question_id: "",
      question_en: "",
      question_type: "single_choice",
    });
    setBanner({ type: "success", text: t("admin.questionSaved") });
  };

  const handleAddOption = async (questionId: string, nextOrder: number) => {
    if (!optionDraft.option_id.trim() || !optionDraft.option_en.trim()) return;
    setBanner(null);
    await createOption.mutateAsync({
      question_id: questionId,
      option_id: optionDraft.option_id,
      option_en: optionDraft.option_en,
      score_value: Number(optionDraft.score_value) || 1,
      category: optionDraft.category,
      display_order: nextOrder,
    });
    setOptionDraft({
      questionId: "",
      option_id: "",
      option_en: "",
      score_value: 3,
      category: "analytical",
    });
    setBanner({ type: "success", text: t("admin.optionSaved") });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.assessmentsTitle")}
        description={t("admin.assessmentsSubtitle")}
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t("admin.newAssessment")}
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

      <div className="space-y-4">
        {assessments.map((assessment) => {
          const isOpen = expandedId === assessment.id;
          return (
            <Card key={assessment.id}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={assessment.is_published ? "teal" : "warning"}>
                      {assessment.is_published ? t("admin.publishedLabel") : t("admin.draftLabel")}
                    </Badge>
                    <Badge variant={assessment.assessment_type === "course" ? "purple" : "navy"}>
                      {assessment.assessment_type === "course"
                        ? `${t("assessment.typeCourseLabel")} · Min. ${assessment.passing_score ?? 75}%`
                        : t("assessment.typeBasicLabel")}
                    </Badge>
                    <Badge variant="outline">{assessment.category}</Badge>
                  </div>
                  <CardTitle className="text-base">
                    {isId ? assessment.title_id : assessment.title_en}
                  </CardTitle>
                  <p className="text-xs text-brand-muted">
                    {isId ? assessment.description_id : assessment.description_en}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setExpandedId(isOpen ? null : assessment.id)}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {t("admin.questionsSection")} ({assessment.questions.length})
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => openEdit(assessment)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeletingId(assessment.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </CardHeader>

              {isOpen && (
                <CardContent className="space-y-4 border-t border-border pt-4">
                  {assessment.questions.map((q) => (
                    <div key={q.id} className="rounded-xl border border-border bg-slate-50/60 p-4">
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold text-brand-ink">
                          {q.display_order}. {isId ? q.question_id : q.question_en}
                        </p>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setOptionDraft((p) => ({
                                ...p,
                                questionId: p.questionId === q.id ? "" : q.id,
                              }))
                            }
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {t("admin.addOption")}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteQuestion.mutate(q.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        </div>
                      </div>

                      <ul className="space-y-1.5">
                        {q.options.map((opt) => (
                          <li
                            key={opt.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 py-1.5 text-xs"
                          >
                            <span>
                              {isId ? opt.option_id : opt.option_en}{" "}
                              <Badge variant="navy" className="ml-1">
                                {opt.category}: {opt.score_value}
                              </Badge>
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteOption.mutate(opt.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-600" />
                            </Button>
                          </li>
                        ))}
                      </ul>

                      {optionDraft.questionId === q.id && (
                        <div className="mt-3 grid gap-2 rounded-xl border border-border bg-white p-3 sm:grid-cols-2">
                          <Input
                            placeholder={t("admin.optionIdLabel")}
                            value={optionDraft.option_id}
                            onChange={(e) =>
                              setOptionDraft((p) => ({ ...p, option_id: e.target.value }))
                            }
                          />
                          <Input
                            placeholder={t("admin.optionEnLabel")}
                            value={optionDraft.option_en}
                            onChange={(e) =>
                              setOptionDraft((p) => ({ ...p, option_en: e.target.value }))
                            }
                          />
                          <Input
                            type="number"
                            placeholder={t("admin.scoreValueLabel")}
                            value={optionDraft.score_value}
                            onChange={(e) =>
                              setOptionDraft((p) => ({
                                ...p,
                                score_value: Number(e.target.value),
                              }))
                            }
                          />
                          <Input
                            placeholder={t("admin.dimensionLabel")}
                            value={optionDraft.category}
                            onChange={(e) =>
                              setOptionDraft((p) => ({ ...p, category: e.target.value }))
                            }
                          />
                          <div className="flex justify-end gap-2 sm:col-span-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setOptionDraft((p) => ({ ...p, questionId: "" }))}
                            >
                              {t("actions.cancel")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={createOption.isPending}
                              onClick={() => handleAddOption(q.id, q.options.length + 1)}
                            >
                              {t("actions.save")}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Add Question Row */}
                  <div className="grid gap-2 rounded-xl border border-dashed border-border p-3 sm:grid-cols-[1fr_1fr_auto]">
                    <Input
                      placeholder={t("admin.questionIdLabel")}
                      value={
                        questionDraft.assessmentId === assessment.id
                          ? questionDraft.question_id
                          : ""
                      }
                      onChange={(e) =>
                        setQuestionDraft({
                          assessmentId: assessment.id,
                          question_id: e.target.value,
                          question_en:
                            questionDraft.assessmentId === assessment.id
                              ? questionDraft.question_en
                              : "",
                          question_type: "single_choice",
                        })
                      }
                    />
                    <Input
                      placeholder={t("admin.questionEnLabel")}
                      value={
                        questionDraft.assessmentId === assessment.id
                          ? questionDraft.question_en
                          : ""
                      }
                      onChange={(e) =>
                        setQuestionDraft({
                          assessmentId: assessment.id,
                          question_id:
                            questionDraft.assessmentId === assessment.id
                              ? questionDraft.question_id
                              : "",
                          question_en: e.target.value,
                          question_type: "single_choice",
                        })
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={createQuestion.isPending}
                      onClick={() =>
                        handleAddQuestion(assessment.id, assessment.questions.length + 1)
                      }
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t("admin.addQuestion")}
                    </Button>
                  </div>
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Create / Edit Assessment Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogTitle className="text-lg font-bold text-brand-navy">
            {editing ? t("admin.editAssessment") : t("admin.newAssessment")}
          </DialogTitle>
          <DialogDescription className="text-xs text-brand-muted">
            {t("admin.assessmentsSubtitle")}
          </DialogDescription>
          <form onSubmit={handleSaveAssessment} className="mt-4 space-y-3.5">
            <div className="space-y-1">
              <Label>{t("admin.titleIdLabel")}</Label>
              <Input
                required
                value={form.title_id}
                onChange={(e) => setForm((p) => ({ ...p, title_id: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.titleEnLabel")}</Label>
              <Input
                required
                value={form.title_en}
                onChange={(e) => setForm((p) => ({ ...p, title_en: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.descIdLabel")}</Label>
              <Textarea
                rows={2}
                value={form.description_id}
                onChange={(e) => setForm((p) => ({ ...p, description_id: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.descEnLabel")}</Label>
              <Textarea
                rows={2}
                value={form.description_en}
                onChange={(e) => setForm((p) => ({ ...p, description_en: e.target.value }))}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{t("assessment.adminTypeLabel")}</Label>
                <select
                  value={form.assessment_type}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      assessment_type: e.target.value === "course" ? "course" : "basic",
                      course_id: e.target.value === "course" ? p.course_id : "",
                    }))
                  }
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
                >
                  <option value="basic">{t("assessment.typeBasicLabel")}</option>
                  <option value="course">{t("assessment.typeCourseLabel")}</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>{t("portfolio.projectCategoryLabel")}</Label>
                <select
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
                >
                  {ASSESSMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {form.assessment_type === "course" && (
              <div className="grid gap-3 rounded-xl border border-brand-teal/30 bg-brand-teal/5 p-3 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label>{t("assessment.adminLinkedCourseLabel")}</Label>
                  <select
                    required
                    value={form.course_id}
                    onChange={(e) => setForm((p) => ({ ...p, course_id: e.target.value }))}
                    className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
                  >
                    <option value="">-- {t("assessment.adminSelectCourse")} --</option>
                    {availableCourses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isId ? c.title_id : c.title_en}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label>{t("assessment.adminPassingScoreLabel")}</Label>
                  <Input
                    type="number"
                    min={1}
                    max={100}
                    value={form.passing_score}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        passing_score: Math.min(100, Math.max(1, Number(e.target.value || 75))),
                      }))
                    }
                  />
                </div>
              </div>
            )}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) => setForm((p) => ({ ...p, is_published: e.target.checked }))}
              />
              {t("admin.publishedLabel")}
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" disabled={saveAssessment.isPending}>
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingId)}
        onOpenChange={(open) => {
          if (!open) setDeletingId(null);
        }}
        title={t("admin.deleteConfirmTitle")}
        description={t("admin.deleteConfirmDesc")}
        destructive
        loading={deleteAssessment.isPending}
        onConfirm={async () => {
          if (!deletingId) return;
          await deleteAssessment.mutateAsync(deletingId);
          setDeletingId(null);
          setBanner({ type: "success", text: t("admin.itemDeleted") });
        }}
      />

      <AdminCertificatesManager />
    </div>
  );
}
