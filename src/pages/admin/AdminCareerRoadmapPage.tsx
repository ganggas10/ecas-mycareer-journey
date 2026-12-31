import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Briefcase,
  CheckCircle2,
  Compass,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  parseStringList,
  platformCmsService,
  type CareerRecRuleRow,
} from "@/services/platform-cms.service";
import { useAdminCourses, useAdminProjects } from "@/hooks/useAdmin";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const ASSESSMENT_CATS: CareerRecRuleRow["assessment_category"][] = [
  "personality",
  "interest",
  "talent",
  "basic_skills",
  "digital_literacy",
  "career_aptitude",
  "entrepreneurship",
];

const CATEGORIES = ["technology", "design", "marketing", "communication", "business", "finance", "data"];

export default function AdminCareerRoadmapPage() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const qc = useQueryClient();

  const [tab, setTab] = useState<"paths" | "rules" | "roadmap">("paths");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const { data: paths = [], isLoading: pathsLoading } = useQuery({
    queryKey: ["admin-career-paths"],
    queryFn: () => platformCmsService.listAllCareerPaths(),
  });
  const { data: rules = [], isLoading: rulesLoading } = useQuery({
    queryKey: ["admin-rec-rules"],
    queryFn: () => platformCmsService.listRecommendationRules(),
  });
  const [selectedPathId, setSelectedPathId] = useState<string>("");
  const activePathId = selectedPathId || paths[0]?.id || "";
  const { data: stages = [] } = useQuery({
    queryKey: ["admin-roadmap-stages", activePathId],
    queryFn: () => platformCmsService.listRoadmapTemplateStages(activePathId),
    enabled: Boolean(activePathId),
  });

  const { data: coursesData } = useAdminCourses();
  const { data: projectsData } = useAdminProjects();
  const courses = coursesData?.courses ?? [];
  const projects = projectsData?.projects ?? [];

  // Forms
  const [pathForm, setPathForm] = useState({
    title_id: "",
    title_en: "",
    description_id: "",
    description_en: "",
    category: "technology",
    skillsText: "",
    is_published: true,
  });

  const [ruleForm, setRuleForm] = useState({
    assessment_category: "interest" as CareerRecRuleRow["assessment_category"],
    dimension_key: "general",
    min_score: 50,
    career_path_id: "",
    recommended_course_id: "",
    note_id: "",
    priority: 1,
  });

  const [stageForm, setStageForm] = useState({
    level: 0,
    display_order: 1,
    title_id: "",
    title_en: "",
    description_id: "",
    description_en: "",
    skillsText: "",
    recommended_course_id: "",
    recommended_project_id: "",
    completion_requirement: "",
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["admin-career-paths"] });
    qc.invalidateQueries({ queryKey: ["admin-rec-rules"] });
    qc.invalidateQueries({ queryKey: ["admin-roadmap-stages"] });
    qc.invalidateQueries({ queryKey: ["career-paths"] });
  };

  const savePathMut = useMutation({
    mutationFn: () =>
      platformCmsService.saveCareerPath({
        title_id: pathForm.title_id,
        title_en: pathForm.title_en || pathForm.title_id,
        description_id: pathForm.description_id,
        description_en: pathForm.description_en || pathForm.description_id,
        category: pathForm.category,
        skill_requirements: pathForm.skillsText.split(",").map((s) => s.trim()).filter(Boolean),
        is_published: pathForm.is_published,
      }),
    onSuccess: () => {
      invalidate();
      setPathForm({
        title_id: "",
        title_en: "",
        description_id: "",
        description_en: "",
        category: "technology",
        skillsText: "",
        is_published: true,
      });
      setBanner({ type: "success", text: isId ? "Bidang karier berhasil disimpan." : "Career path saved." });
    },
  });

  const deletePathMut = useMutation({
    mutationFn: (id: string) => platformCmsService.deleteCareerPath(id),
    onSuccess: invalidate,
  });

  const saveRuleMut = useMutation({
    mutationFn: () =>
      platformCmsService.saveRecommendationRule({
        assessment_category: ruleForm.assessment_category,
        dimension_key: ruleForm.dimension_key || "general",
        min_score: Number(ruleForm.min_score),
        career_path_id: ruleForm.career_path_id || paths[0]?.id || "",
        recommended_course_ids: ruleForm.recommended_course_id ? [ruleForm.recommended_course_id] : [],
        recommendation_note_id: ruleForm.note_id,
        recommendation_note_en: ruleForm.note_id,
        priority: Number(ruleForm.priority),
        is_active: true,
      }),
    onSuccess: () => {
      invalidate();
      setBanner({ type: "success", text: isId ? "Aturan rekomendasi berhasil disimpan." : "Recommendation rule saved." });
    },
  });

  const deleteRuleMut = useMutation({
    mutationFn: (id: string) => platformCmsService.deleteRecommendationRule(id),
    onSuccess: invalidate,
  });

  const saveStageMut = useMutation({
    mutationFn: () =>
      platformCmsService.saveRoadmapTemplateStage({
        career_path_id: activePathId,
        level: Number(stageForm.level),
        display_order: Number(stageForm.display_order),
        title_id: stageForm.title_id,
        title_en: stageForm.title_en || stageForm.title_id,
        description_id: stageForm.description_id,
        description_en: stageForm.description_en || stageForm.description_id,
        required_skills: stageForm.skillsText.split(",").map((s) => s.trim()).filter(Boolean),
        recommended_course_id: stageForm.recommended_course_id || null,
        recommended_project_id: stageForm.recommended_project_id || null,
        completion_requirement: stageForm.completion_requirement,
      }),
    onSuccess: () => {
      invalidate();
      setStageForm((prev) => ({
        ...prev,
        title_id: "",
        title_en: "",
        description_id: "",
        description_en: "",
        skillsText: "",
        completion_requirement: "",
        display_order: prev.display_order + 1,
      }));
      setBanner({ type: "success", text: isId ? "Tahapan roadmap berhasil ditambahkan." : "Roadmap stage added." });
    },
  });

  const deleteStageMut = useMutation({
    mutationFn: (id: string) => platformCmsService.deleteRoadmapTemplateStage(id),
    onSuccess: invalidate,
  });

  if (pathsLoading || rulesLoading) return <LoadingSpinner />;

  const pathMap = new Map(paths.map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.careerRoadmapTitle")}
        description={t("admin.careerRoadmapSubtitle")}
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
          <Button size="sm" variant={tab === "paths" ? "navy" : "outline"} onClick={() => setTab("paths")}>
            <Briefcase className="h-4 w-4" />
            {isId ? "Bidang Karier" : "Career Paths"} ({paths.length})
          </Button>
          <Button size="sm" variant={tab === "rules" ? "navy" : "outline"} onClick={() => setTab("rules")}>
            <Sparkles className="h-4 w-4" />
            {isId ? "Aturan Rekomendasi" : "Recommendation Rules"} ({rules.length})
          </Button>
          <Button size="sm" variant={tab === "roadmap" ? "navy" : "outline"} onClick={() => setTab("roadmap")}>
            <Compass className="h-4 w-4" />
            {isId ? "Template Roadmap" : "Roadmap Templates"} ({stages.length})
          </Button>
        </div>

        {/* TAB 1: CAREER PATHS */}
        {tab === "paths" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">{isId ? "Tambah Bidang Karier" : "Add Career Path"}</CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!pathForm.title_id.trim()) return;
                    void savePathMut.mutateAsync();
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-1">
                    <Label>{t("admin.titleIdLabel")} *</Label>
                    <Input
                      required
                      value={pathForm.title_id}
                      onChange={(e) => setPathForm({ ...pathForm, title_id: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{t("admin.titleEnLabel")}</Label>
                    <Input
                      value={pathForm.title_en}
                      onChange={(e) => setPathForm({ ...pathForm, title_en: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{t("portfolio.projectCategoryLabel")}</Label>
                    <select
                      value={pathForm.category}
                      onChange={(e) => setPathForm({ ...pathForm, category: e.target.value })}
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>{t("company.jobFields.skills")}</Label>
                    <Input
                      value={pathForm.skillsText}
                      onChange={(e) => setPathForm({ ...pathForm, skillsText: e.target.value })}
                      placeholder="HTML, CSS, JavaScript, Git"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{t("admin.descIdLabel")}</Label>
                    <Textarea
                      rows={3}
                      value={pathForm.description_id}
                      onChange={(e) => setPathForm({ ...pathForm, description_id: e.target.value })}
                    />
                  </div>
                  <Button type="submit" variant="teal" className="w-full" disabled={savePathMut.isPending}>
                    {savePathMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {t("actions.save")}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-3 lg:col-span-7">
              {paths.map((p) => (
                <Card key={p.id}>
                  <CardContent className="flex items-start justify-between gap-3 p-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-brand-navy">{isId ? p.title_id : p.title_en}</p>
                        <Badge variant="outline">{p.category}</Badge>
                        <Badge variant={p.is_published ? "teal" : "warning"}>
                          {p.is_published ? t("admin.publishedLabel") : t("admin.draftLabel")}
                        </Badge>
                      </div>
                      <p className="text-xs text-brand-muted">{isId ? p.description_id : p.description_en}</p>
                      <div className="flex flex-wrap gap-1">
                        {parseStringList(p.skill_requirements).map((s) => (
                          <Badge key={s} variant="outline">
                            {s}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600"
                      onClick={() => void deletePathMut.mutateAsync(p.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: CAREER RECOMMENDATION RULES */}
        {tab === "rules" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle className="text-base">
                  {isId ? "Tambah Pemetaan Asesmen → Karier" : "Add Assessment → Career Mapping"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!paths.length) return;
                    void saveRuleMut.mutateAsync();
                  }}
                  className="space-y-3"
                >
                  <div className="space-y-1">
                    <Label>{isId ? "Kategori Asesmen" : "Assessment Category"}</Label>
                    <select
                      value={ruleForm.assessment_category}
                      onChange={(e) =>
                        setRuleForm({
                          ...ruleForm,
                          assessment_category: e.target.value as CareerRecRuleRow["assessment_category"],
                        })
                      }
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      {ASSESSMENT_CATS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label>{isId ? "Dimensi Skor" : "Score Dimension"}</Label>
                      <Input
                        value={ruleForm.dimension_key}
                        onChange={(e) => setRuleForm({ ...ruleForm, dimension_key: e.target.value })}
                        placeholder="general / analytical"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>{isId ? "Skor Minimum (%)" : "Min Score (%)"}</Label>
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={ruleForm.min_score}
                        onChange={(e) => setRuleForm({ ...ruleForm, min_score: Number(e.target.value) })}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label>{isId ? "Bidang Karier Rekomendasi" : "Recommended Career Path"}</Label>
                    <select
                      value={ruleForm.career_path_id || paths[0]?.id || ""}
                      onChange={(e) => setRuleForm({ ...ruleForm, career_path_id: e.target.value })}
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      {paths.map((p) => (
                        <option key={p.id} value={p.id}>
                          {isId ? p.title_id : p.title_en}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <Label>{isId ? "Kursus yang Direkomendasikan (Opsional)" : "Recommended Course"}</Label>
                    <select
                      value={ruleForm.recommended_course_id}
                      onChange={(e) => setRuleForm({ ...ruleForm, recommended_course_id: e.target.value })}
                      className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="">—</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {isId ? c.title_id : c.title_en}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Button type="submit" variant="teal" className="w-full" disabled={saveRuleMut.isPending}>
                    {saveRuleMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    {t("actions.save")}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-3 lg:col-span-7">
              {rules.length === 0 ? (
                <Card>
                  <CardContent className="py-10 text-center text-sm text-brand-muted">
                    {isId
                      ? "Belum ada aturan kustom. Tambahkan pemetaan di kiri agar hasil asesmen User memakai aturan Admin."
                      : "No custom rules yet. Add mappings on the left to drive User assessment recommendations."}
                  </CardContent>
                </Card>
              ) : (
                rules.map((r) => {
                  const cp = pathMap.get(r.career_path_id);
                  return (
                    <Card key={r.id}>
                      <CardContent className="flex items-center justify-between gap-3 p-4 text-xs">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="navy">{r.assessment_category}</Badge>
                            <Badge variant="outline">
                              {r.dimension_key} ≥ {r.min_score}%
                            </Badge>
                            <span className="font-bold text-brand-teal">
                              → {cp ? (isId ? cp.title_id : cp.title_en) : r.career_path_id}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          onClick={() => void deleteRuleMut.mutateAsync(r.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ROADMAP TEMPLATE STAGES */}
        {tab === "roadmap" && (
          <div className="space-y-4">
            <div className="max-w-md space-y-1">
              <Label>{isId ? "Pilih Bidang Karier untuk Diatur Tahapannya" : "Select Career Path"}</Label>
              <select
                value={activePathId}
                onChange={(e) => setSelectedPathId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-white px-3 text-sm"
              >
                {paths.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isId ? p.title_id : p.title_en}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle className="text-base">
                    {isId ? "Tambah Tahapan Roadmap" : "Add Roadmap Stage"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!activePathId || !stageForm.title_id.trim()) return;
                      void saveStageMut.mutateAsync();
                    }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label>Level (0–7)</Label>
                        <select
                          value={stageForm.level}
                          onChange={(e) => setStageForm({ ...stageForm, level: Number(e.target.value) })}
                          className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                        >
                          {[0, 1, 2, 3, 4, 5, 6, 7].map((lvl) => (
                            <option key={lvl} value={lvl}>
                              LEVEL {lvl}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-1">
                        <Label>{t("admin.orderLabel")}</Label>
                        <Input
                          type="number"
                          min={1}
                          value={stageForm.display_order}
                          onChange={(e) =>
                            setStageForm({ ...stageForm, display_order: Number(e.target.value) })
                          }
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label>{t("admin.titleIdLabel")} *</Label>
                      <Input
                        required
                        value={stageForm.title_id}
                        onChange={(e) => setStageForm({ ...stageForm, title_id: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>{t("admin.descIdLabel")}</Label>
                      <Textarea
                        rows={2}
                        value={stageForm.description_id}
                        onChange={(e) => setStageForm({ ...stageForm, description_id: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>{t("company.jobFields.skills")}</Label>
                      <Input
                        value={stageForm.skillsText}
                        onChange={(e) => setStageForm({ ...stageForm, skillsText: e.target.value })}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>{isId ? "Kursus Terkait" : "Linked Course"}</Label>
                      <select
                        value={stageForm.recommended_course_id}
                        onChange={(e) =>
                          setStageForm({ ...stageForm, recommended_course_id: e.target.value })
                        }
                        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      >
                        <option value="">—</option>
                        {courses.map((c) => (
                          <option key={c.id} value={c.id}>
                            {isId ? c.title_id : c.title_en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label>{isId ? "Proyek Praktik Terkait" : "Linked Project"}</Label>
                      <select
                        value={stageForm.recommended_project_id}
                        onChange={(e) =>
                          setStageForm({ ...stageForm, recommended_project_id: e.target.value })
                        }
                        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      >
                        <option value="">—</option>
                        {projects.map((pr) => (
                          <option key={pr.id} value={pr.id}>
                            {isId ? pr.title_id : pr.title_en}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label>{isId ? "Syarat Penyelesaian" : "Completion Requirement"}</Label>
                      <Input
                        value={stageForm.completion_requirement}
                        onChange={(e) =>
                          setStageForm({ ...stageForm, completion_requirement: e.target.value })
                        }
                        placeholder={isId ? "misal: Selesaikan 1 kursus & lulus kuis" : "e.g. Complete 1 course"}
                      />
                    </div>
                    <Button type="submit" variant="teal" className="w-full" disabled={saveStageMut.isPending}>
                      {saveStageMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                      {t("actions.save")}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <div className="space-y-3 lg:col-span-7">
                {stages.length === 0 ? (
                  <Card>
                    <CardContent className="py-10 text-center text-sm text-brand-muted">
                      {isId
                        ? "Belum ada tahapan kustom untuk jalur karier ini (User akan memakai template 8 level bawaan)."
                        : "No custom stages configured yet (learners use the default 8-level journey)."}
                    </CardContent>
                  </Card>
                ) : (
                  stages.map((st) => (
                    <Card key={st.id}>
                      <CardContent className="flex items-start justify-between gap-3 p-4 text-xs">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="navy">LEVEL {st.level}</Badge>
                            <span className="font-bold text-brand-ink">
                              {isId ? st.title_id : st.title_en}
                            </span>
                          </div>
                          <p className="text-brand-muted">{isId ? st.description_id : st.description_en}</p>
                          {st.completion_requirement && (
                            <p className="font-medium text-brand-teal">
                              {isId ? "Syarat" : "Requirement"}: {st.completion_requirement}
                            </p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600"
                          onClick={() => void deleteStageMut.mutateAsync(st.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
