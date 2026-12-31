import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, FolderKanban, Loader2, Plus, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCompanyMutations, useCompanyProjects, useMyCompany } from "@/hooks/useCompany";
import { useLanguage } from "@/hooks/useLanguage";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const CATEGORIES = ["technology", "design", "marketing", "communication", "business", "finance", "data"];

export default function CompanyProjectsPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { userId } = useAuth();
  const { data: company, isLoading: compLoading } = useMyCompany(userId ?? undefined);
  const {
    data: projects = [],
    isLoading: projLoading,
    error,
    refetch,
  } = useCompanyProjects(company?.id);
  const { proposeProject } = useCompanyMutations(userId ?? undefined, company?.id);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [form, setForm] = useState({
    title_id: "",
    title_en: "",
    description_id: "",
    description_en: "",
    category: "technology",
    difficulty: "beginner",
    instructionsText: "",
  });

  if (compLoading || projLoading) return <LoadingSpinner />;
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

  const isVerified = company.verification_status === "verified";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      const instructions = form.instructionsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      await proposeProject.mutateAsync({
        title_id: form.title_id,
        title_en: form.title_en || form.title_id,
        description_id: form.description_id,
        description_en: form.description_en || form.description_id,
        category: form.category,
        difficulty: form.difficulty,
        instructions,
      });
      setDialogOpen(false);
      setForm({
        title_id: "",
        title_en: "",
        description_id: "",
        description_en: "",
        category: "technology",
        difficulty: "beginner",
        instructionsText: "",
      });
      setBanner({ type: "success", text: t("company.projectProposedSuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("company.eyebrow")}
        title={t("company.projectsTitle")}
        description={t("company.projectsSubtitle")}
        actions={
          <Button
            variant="teal"
            size="sm"
            disabled={!isVerified}
            onClick={() => setDialogOpen(true)}
          >
            <Plus className="h-4 w-4" />
            {t("company.proposeProjectButton")}
          </Button>
        }
      />

      <div className="container space-y-5 py-8">
        {!isVerified && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t("company.verifiedOnlyProjectsHint")}</span>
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

        {projects.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <FolderKanban className="mx-auto h-10 w-10 text-brand-muted" />
              <p className="mt-3 text-sm font-semibold text-brand-ink">
                {t("company.noProjectsYet")}
              </p>
              <p className="mt-1 text-xs text-brand-muted">{t("company.noProjectsDesc")}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {projects.map((p) => (
              <Card key={p.id}>
                <CardContent className="space-y-2 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-brand-navy">
                      {language === "id" ? p.title_id : p.title_en}
                    </h3>
                    <Badge variant="purple">{t("projects.type.real_world")}</Badge>
                    <Badge
                      variant={
                        p.approval_status === "approved"
                          ? "teal"
                          : p.approval_status === "rejected"
                            ? "destructive"
                            : "warning"
                      }
                    >
                      {t(`company.moderation.${p.approval_status}`)}
                    </Badge>
                    <Badge variant="outline">{p.category}</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-brand-muted">
                    {language === "id" ? p.description_id : p.description_en}
                  </p>
                  {p.review_notes && (
                    <p className="text-xs text-amber-800">
                      {t("company.adminNotesLabel")}: {p.review_notes}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Propose Real-World Project Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogTitle>{t("company.proposeProjectButton")}</DialogTitle>
          <DialogDescription>{t("company.proposeProjectDesc")}</DialogDescription>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("admin.titleIdLabel")} *</Label>
                <Input
                  required
                  value={form.title_id}
                  onChange={(e) => setForm({ ...form, title_id: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("admin.titleEnLabel")}</Label>
                <Input
                  value={form.title_en}
                  onChange={(e) => setForm({ ...form, title_en: e.target.value })}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{t("portfolio.projectCategoryLabel")}</Label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("company.projectDifficultyLabel")}</Label>
                <select
                  value={form.difficulty}
                  onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.descIdLabel")} *</Label>
              <Textarea
                required
                rows={3}
                value={form.description_id}
                onChange={(e) => setForm({ ...form, description_id: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.descEnLabel")}</Label>
              <Textarea
                rows={3}
                value={form.description_en}
                onChange={(e) => setForm({ ...form, description_en: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label>{t("admin.instructionsLabel")}</Label>
              <Textarea
                rows={4}
                value={form.instructionsText}
                onChange={(e) => setForm({ ...form, instructionsText: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={proposeProject.isPending}>
                {proposeProject.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("company.submitProjectProposal")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
