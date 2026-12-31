import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useAdminCourses, useAdminMutations } from "@/hooks/useAdmin";
import type { AdminCourseWithStructure } from "@/services/admin.service";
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
import { CourseQuizManager } from "@/components/admin/CourseQuizManager";

const CATEGORIES = ["technology", "design", "marketing", "communication", "business", "finance", "data"];

export default function AdminCoursesPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useAdminCourses();
  const {
    saveCourse,
    deleteCourse,
    createModule,
    deleteModule,
    createLesson,
    deleteLesson,
    issueCertificate,
  } = useAdminMutations(userId ?? undefined);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Course Dialog State
  const [courseDialogOpen, setCourseDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<AdminCourseWithStructure | null>(null);
  const [courseForm, setCourseForm] = useState({
    title_id: "",
    title_en: "",
    description_id: "",
    description_en: "",
    category: "technology",
    difficulty: "beginner",
    is_published: true,
    is_free: true,
  });

  // Inline Module / Lesson Forms
  const [moduleForm, setModuleForm] = useState({ courseId: "", title_id: "", title_en: "" });
  const [lessonForm, setLessonForm] = useState({
    moduleId: "",
    title_id: "",
    title_en: "",
    content_id: "",
    content_en: "",
    video_url: "",
    duration_minutes: 15,
  });

  const [deletingCourseId, setDeletingCourseId] = useState<string | null>(null);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }

  const courses = data?.courses ?? [];
  const completedEnrollments = data?.completedEnrollments ?? [];
  const isId = i18n.language === "id";

  const openCreateCourse = () => {
    setEditingCourse(null);
    setCourseForm({
      title_id: "",
      title_en: "",
      description_id: "",
      description_en: "",
      category: "technology",
      difficulty: "beginner",
      is_published: true,
      is_free: true,
    });
    setCourseDialogOpen(true);
  };

  const openEditCourse = (c: AdminCourseWithStructure) => {
    setEditingCourse(c);
    setCourseForm({
      title_id: c.title_id,
      title_en: c.title_en,
      description_id: c.description_id,
      description_en: c.description_en,
      category: c.category,
      difficulty: c.difficulty,
      is_published: c.is_published,
      is_free: c.is_free,
    });
    setCourseDialogOpen(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseForm.title_id.trim() || !courseForm.title_en.trim()) return;
    setBanner(null);
    try {
      await saveCourse.mutateAsync({ id: editingCourse?.id, ...courseForm });
      setCourseDialogOpen(false);
      setBanner({ type: "success", text: t("admin.courseSaved") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleAddModule = async (courseId: string, nextOrder: number) => {
    if (!moduleForm.title_id.trim() || !moduleForm.title_en.trim()) return;
    setBanner(null);
    await createModule.mutateAsync({
      course_id: courseId,
      title_id: moduleForm.title_id,
      title_en: moduleForm.title_en,
      display_order: nextOrder,
    });
    setModuleForm({ courseId: "", title_id: "", title_en: "" });
    setBanner({ type: "success", text: t("admin.moduleSaved") });
  };

  const handleAddLesson = async (moduleId: string, nextOrder: number) => {
    if (!lessonForm.title_id.trim() || !lessonForm.title_en.trim()) return;
    setBanner(null);
    await createLesson.mutateAsync({
      module_id: moduleId,
      title_id: lessonForm.title_id,
      title_en: lessonForm.title_en,
      content_id: lessonForm.content_id,
      content_en: lessonForm.content_en,
      video_url: lessonForm.video_url || null,
      duration_minutes: Number(lessonForm.duration_minutes) || 10,
      display_order: nextOrder,
    });
    setLessonForm({
      moduleId: "",
      title_id: "",
      title_en: "",
      content_id: "",
      content_en: "",
      video_url: "",
      duration_minutes: 15,
    });
    setBanner({ type: "success", text: t("admin.lessonSaved") });
  };

  const handleIssueCert = async (targetUserId: string, courseId: string) => {
    setBanner(null);
    try {
      await issueCertificate.mutateAsync({ targetUserId, courseId });
      setBanner({ type: "success", text: t("admin.certIssuedSuccess") });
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
        title={t("admin.coursesTitle")}
        description={t("admin.coursesSubtitle")}
        actions={
          <Button type="button" onClick={openCreateCourse}>
            <Plus className="h-4 w-4" />
            {t("admin.newCourse")}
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

      {/* Courses List */}
      <div className="space-y-4">
        {courses.map((course) => {
          const isOpen = expandedId === course.id;
          return (
            <Card key={course.id}>
              <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={course.is_published ? "teal" : "warning"}>
                      {course.is_published ? t("admin.publishedLabel") : t("admin.draftLabel")}
                    </Badge>
                    <Badge variant={course.is_free ? "default" : "purple"}>
                      {course.is_free ? t("learning.freeBadge") : t("learning.premiumBadge")}
                    </Badge>
                    <Badge variant="outline">{course.category}</Badge>
                    <Badge variant="outline">{course.difficulty}</Badge>
                  </div>
                  <CardTitle className="text-base">
                    {isId ? course.title_id : course.title_en}
                  </CardTitle>
                  <p className="text-xs text-brand-muted">
                    {isId ? course.description_id : course.description_en}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setExpandedId(isOpen ? null : course.id)}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {t("admin.modulesSection")} ({course.modules.length})
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => openEditCourse(course)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setDeletingCourseId(course.id)}
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              </CardHeader>

              {isOpen && (
                <CardContent className="space-y-4 border-t border-border pt-4">
                  {course.modules.map((mod) => (
                    <div key={mod.id} className="rounded-xl border border-border bg-slate-50/60 p-4">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-brand-ink">
                          {mod.display_order}. {isId ? mod.title_id : mod.title_en}
                        </p>
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setLessonForm((prev) => ({
                                ...prev,
                                moduleId: prev.moduleId === mod.id ? "" : mod.id,
                              }))
                            }
                          >
                            <Plus className="h-3.5 w-3.5" />
                            {t("admin.addLesson")}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => deleteModule.mutate(mod.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                          </Button>
                        </div>
                      </div>

                      <ul className="space-y-1.5">
                        {mod.lessons.map((lesson) => (
                          <li
                            key={lesson.id}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border bg-white px-3 py-2 text-xs"
                          >
                            <span>
                              <strong>{lesson.display_order}.</strong>{" "}
                              {isId ? lesson.title_id : lesson.title_en} ({lesson.duration_minutes}{" "}
                              m)
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => deleteLesson.mutate(lesson.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-600" />
                            </Button>
                          </li>
                        ))}
                      </ul>

                      {lessonForm.moduleId === mod.id && (
                        <div className="mt-3 space-y-2.5 rounded-xl border border-border bg-white p-3">
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Input
                              placeholder={t("admin.titleIdLabel")}
                              value={lessonForm.title_id}
                              onChange={(e) =>
                                setLessonForm((p) => ({ ...p, title_id: e.target.value }))
                              }
                            />
                            <Input
                              placeholder={t("admin.titleEnLabel")}
                              value={lessonForm.title_en}
                              onChange={(e) =>
                                setLessonForm((p) => ({ ...p, title_en: e.target.value }))
                              }
                            />
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Textarea
                              rows={2}
                              placeholder={t("admin.contentIdLabel")}
                              value={lessonForm.content_id}
                              onChange={(e) =>
                                setLessonForm((p) => ({ ...p, content_id: e.target.value }))
                              }
                            />
                            <Textarea
                              rows={2}
                              placeholder={t("admin.contentEnLabel")}
                              value={lessonForm.content_en}
                              onChange={(e) =>
                                setLessonForm((p) => ({ ...p, content_en: e.target.value }))
                              }
                            />
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <Input
                              placeholder={t("admin.videoUrlLabel")}
                              value={lessonForm.video_url}
                              onChange={(e) =>
                                setLessonForm((p) => ({ ...p, video_url: e.target.value }))
                              }
                            />
                            <Input
                              type="number"
                              min={1}
                              placeholder={t("admin.durationLabel")}
                              value={lessonForm.duration_minutes}
                              onChange={(e) =>
                                setLessonForm((p) => ({
                                  ...p,
                                  duration_minutes: Number(e.target.value),
                                }))
                              }
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setLessonForm((p) => ({ ...p, moduleId: "" }))}
                            >
                              {t("actions.cancel")}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={createLesson.isPending}
                              onClick={() => handleAddLesson(mod.id, mod.lessons.length + 1)}
                            >
                              {t("actions.save")}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {/* Add Module Form */}
                  <div className="flex flex-col gap-2 rounded-xl border border-dashed border-border p-3 sm:flex-row">
                    <Input
                      placeholder={t("admin.titleIdLabel")}
                      value={moduleForm.courseId === course.id ? moduleForm.title_id : ""}
                      onChange={(e) =>
                        setModuleForm({
                          courseId: course.id,
                          title_id: e.target.value,
                          title_en:
                            moduleForm.courseId === course.id ? moduleForm.title_en : "",
                        })
                      }
                    />
                    <Input
                      placeholder={t("admin.titleEnLabel")}
                      value={moduleForm.courseId === course.id ? moduleForm.title_en : ""}
                      onChange={(e) =>
                        setModuleForm({
                          courseId: course.id,
                          title_id:
                            moduleForm.courseId === course.id ? moduleForm.title_id : "",
                          title_en: e.target.value,
                        })
                      }
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={createModule.isPending}
                      onClick={() => handleAddModule(course.id, course.modules.length + 1)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t("admin.addModule")}
                    </Button>
                  </div>

                  <CourseQuizManager courseId={course.id} />
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Verified Certificate Issuance Panel */}
      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <Award className="h-5 w-5 text-brand-teal" />
          <CardTitle>{t("admin.issueCertTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {completedEnrollments.length === 0 ? (
            <p className="text-sm text-brand-muted">{t("admin.noCompletedEnrollments")}</p>
          ) : (
            <div className="space-y-2.5">
              {completedEnrollments.map((item) => (
                <div
                  key={item.enrollment_id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-slate-50/70 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-brand-ink">{item.user_name}</p>
                    <p className="text-xs text-brand-muted">
                      {isId ? item.course_title_id : item.course_title_en}
                    </p>
                  </div>
                  {item.certificate_number ? (
                    <Badge variant="teal">
                      {t("admin.certAlreadyIssued")} ({item.certificate_number})
                    </Badge>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      disabled={issueCertificate.isPending}
                      onClick={() => handleIssueCert(item.user_id, item.course_id)}
                    >
                      <Award className="h-4 w-4" />
                      {t("admin.issueCertButton")}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Course Create / Edit Modal */}
      <Dialog open={courseDialogOpen} onOpenChange={setCourseDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogTitle className="text-lg font-bold text-brand-navy">
            {editingCourse ? t("admin.editCourse") : t("admin.newCourse")}
          </DialogTitle>
          <DialogDescription className="text-xs text-brand-muted">
            {t("admin.coursesSubtitle")}
          </DialogDescription>
          <form onSubmit={handleSaveCourse} className="mt-4 space-y-3.5">
            <div className="space-y-1">
              <Label>{t("admin.titleIdLabel")}</Label>
              <Input
                required
                value={courseForm.title_id}
                onChange={(e) => setCourseForm((p) => ({ ...p, title_id: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.titleEnLabel")}</Label>
              <Input
                required
                value={courseForm.title_en}
                onChange={(e) => setCourseForm((p) => ({ ...p, title_en: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.descIdLabel")}</Label>
              <Textarea
                rows={2}
                value={courseForm.description_id}
                onChange={(e) => setCourseForm((p) => ({ ...p, description_id: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>{t("admin.descEnLabel")}</Label>
              <Textarea
                rows={2}
                value={courseForm.description_en}
                onChange={(e) => setCourseForm((p) => ({ ...p, description_en: e.target.value }))}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{t("portfolio.projectCategoryLabel")}</Label>
                <select
                  value={courseForm.category}
                  onChange={(e) => setCourseForm((p) => ({ ...p, category: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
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
                  value={courseForm.difficulty}
                  onChange={(e) => setCourseForm((p) => ({ ...p, difficulty: e.target.value }))}
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
                >
                  <option value="beginner">beginner</option>
                  <option value="intermediate">intermediate</option>
                  <option value="advanced">advanced</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-1 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={courseForm.is_published}
                  onChange={(e) =>
                    setCourseForm((p) => ({ ...p, is_published: e.target.checked }))
                  }
                />
                {t("admin.publishedLabel")}
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={courseForm.is_free}
                  onChange={(e) => setCourseForm((p) => ({ ...p, is_free: e.target.checked }))}
                />
                {t("admin.freeCourseLabel")}
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCourseDialogOpen(false)}
              >
                {t("actions.cancel")}
              </Button>
              <Button type="submit" disabled={saveCourse.isPending}>
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingCourseId)}
        onOpenChange={(open) => {
          if (!open) setDeletingCourseId(null);
        }}
        title={t("admin.deleteConfirmTitle")}
        description={t("admin.deleteCourseConfirm")}
        destructive
        loading={deleteCourse.isPending}
        onConfirm={async () => {
          if (!deletingCourseId) return;
          await deleteCourse.mutateAsync(deletingCourseId);
          setDeletingCourseId(null);
          setBanner({ type: "success", text: t("admin.itemDeleted") });
        }}
      />
    </div>
  );
}
