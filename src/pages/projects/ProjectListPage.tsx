import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { FlaskConical, Info, Search } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProjectsCatalog } from "@/hooks/useProjects";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function ProjectListPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data: projects = [], isLoading, error, refetch } = useProjectsCatalog(userId ?? undefined);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [projectType, setProjectType] = useState("all");

  const categories = useMemo(
    () => Array.from(new Set(projects.map((p) => p.category))).sort(),
    [projects],
  );

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    const isId = i18n.language === "id";
    return projects.filter((project) => {
      if (category !== "all" && project.category !== category) return false;
      if (difficulty !== "all" && project.difficulty !== difficulty) return false;
      if (projectType !== "all" && project.project_type !== projectType) return false;
      if (q) {
        const title = (isId ? project.title_id : project.title_en).toLowerCase();
        const desc = (isId ? project.description_id : project.description_en).toLowerCase();
        if (!title.includes(q) && !desc.includes(q)) return false;
      }
      return true;
    });
  }, [projects, category, difficulty, projectType, search, i18n.language]);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("projects.eyebrow")}
        title={t("projects.title")}
        description={t("projects.subtitle")}
      />

      {/* Transparent Simulation vs Real-World Distinction Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-purple-200 bg-purple-50/70 p-4 text-sm text-brand-navy">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-purple" />
        <div>
          <p className="font-semibold">{t("projects.simulationNoticeTitle")}</p>
          <p className="mt-0.5 text-xs text-brand-muted">{t("projects.simulationNoticeDesc")}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-border bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("projects.searchPlaceholder")}
            className="pl-9"
            aria-label={t("projects.searchPlaceholder")}
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          aria-label={t("learning.allCategories")}
        >
          <option value="all">{t("learning.allCategories")}</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {t(`learning.categories.${cat}`, { defaultValue: cat })}
            </option>
          ))}
        </select>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          aria-label={t("learning.allDifficulties")}
        >
          <option value="all">{t("learning.allDifficulties")}</option>
          <option value="beginner">{t("learning.difficulty.beginner")}</option>
          <option value="intermediate">{t("learning.difficulty.intermediate")}</option>
          <option value="advanced">{t("learning.difficulty.advanced")}</option>
        </select>

        <select
          value={projectType}
          onChange={(e) => setProjectType(e.target.value)}
          className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          aria-label={t("projects.allTypes")}
        >
          <option value="all">{t("projects.allTypes")}</option>
          <option value="simulation">{t("projects.type.simulation")}</option>
          <option value="real_world">{t("projects.type.real_world")}</option>
        </select>
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <EmptyState
          icon={<FlaskConical className="h-6 w-6" />}
          title={t("projects.emptyTitle")}
          description={t("projects.emptyDesc")}
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearch("");
                setCategory("all");
                setDifficulty("all");
                setProjectType("all");
              }}
            >
              {t("projects.allTypes")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredProjects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </div>
  );
}
