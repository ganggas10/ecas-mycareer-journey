import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, FlaskConical, ListChecks } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReviewStatusBadge } from "@/components/projects/ReviewStatusBadge";
import type { ProjectCatalogItem } from "@/services/project.service";

interface ProjectCardProps {
  project: ProjectCatalogItem;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const title = isId ? project.title_id : project.title_en;
  const description = isId ? project.description_id : project.description_en;

  const categoryLabel = t(`learning.categories.${project.category}`, {
    defaultValue: project.category,
  });
  const difficultyLabel = t(`learning.difficulty.${project.difficulty}`, {
    defaultValue: project.difficulty,
  });

  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
      <CardHeader className="space-y-2.5 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={project.project_type === "simulation" ? "purple" : "navy"}>
            <FlaskConical className="h-3 w-3" />
            {t(`projects.type.${project.project_type}`)}
          </Badge>
          <ReviewStatusBadge status={project.latestSubmission?.status} />
        </div>
        <CardTitle className="line-clamp-2 text-base leading-snug">
          <Link to={`/dashboard/projects/${project.id}`} className="hover:text-primary">
            {title}
          </Link>
        </CardTitle>
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">{categoryLabel}</Badge>
          <Badge variant="outline">{difficultyLabel}</Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <p className="line-clamp-3 text-sm text-brand-muted">{description}</p>
        {project.instructionsList.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-brand-muted">
            <ListChecks className="h-3.5 w-3.5 text-brand-teal" />
            <span>
              {project.instructionsList.length} {t("projects.instructionsTitle").toLowerCase()}
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
        <Button asChild size="sm" variant="outline" className="flex-1">
          <Link to={`/dashboard/projects/${project.id}`}>{t("projects.viewBrief")}</Link>
        </Button>
        <Button asChild size="sm" className="flex-1">
          <Link to={`/dashboard/projects/${project.id}/submit`}>
            {t("projects.openSubmission")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
