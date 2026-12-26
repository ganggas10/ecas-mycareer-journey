import { useTranslation } from "react-i18next";
import { ExternalLink, Eye, EyeOff, FolderKanban, Pencil, Trash2 } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { parseStringArray } from "@/services/portfolio.service";
import type { Json } from "@/types/database";

export interface GalleryProjectItem {
  id: string;
  title: string;
  description: string;
  category: string;
  image_url: string | null;
  external_url: string | null;
  skills: Json;
  is_public?: boolean;
}

interface ProjectGalleryProps {
  items: GalleryProjectItem[];
  editable?: boolean;
  onEdit?: (item: GalleryProjectItem) => void;
  onDelete?: (item: GalleryProjectItem) => void;
}

export function ProjectGallery({ items, editable = false, onEdit, onDelete }: ProjectGalleryProps) {
  const { t } = useTranslation();

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-slate-50/70 px-6 py-10 text-center">
        <FolderKanban className="mx-auto mb-2 h-8 w-8 text-brand-muted/60" />
        <p className="text-sm font-medium text-brand-muted">{t("portfolio.publicNoProjects")}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {items.map((item) => {
        const skills = parseStringArray(item.skills);
        const categoryLabel = t(`learning.categories.${item.category}`, {
          defaultValue: item.category,
        });

        return (
          <Card key={item.id} className="flex h-full flex-col overflow-hidden">
            {item.image_url && (
              <div className="h-44 w-full overflow-hidden border-b border-border bg-slate-100">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
            )}

            <CardHeader className="space-y-2 pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="outline">{categoryLabel}</Badge>
                {editable && (
                  <Badge variant={item.is_public ? "teal" : "warning"}>
                    {item.is_public ? (
                      <>
                        <Eye className="h-3 w-3" />
                        {t("portfolio.publicBadge")}
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3 w-3" />
                        {t("portfolio.privateBadge")}
                      </>
                    )}
                  </Badge>
                )}
              </div>
              <CardTitle className="text-base leading-snug">{item.title}</CardTitle>
            </CardHeader>

            <CardContent className="flex-1 space-y-3">
              <p className="whitespace-pre-line text-sm text-brand-muted">{item.description}</p>
              {skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {skills.map((skill) => (
                    <Badge key={skill} variant="default">
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
              {item.external_url ? (
                <Button asChild size="sm" variant="outline">
                  <a href={item.external_url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t("portfolio.viewExternal")}
                  </a>
                </Button>
              ) : (
                <span />
              )}

              {editable && (
                <div className="flex items-center gap-1.5">
                  {onEdit && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onEdit(item)}
                      aria-label={t("portfolio.editProjectTitle")}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  )}
                  {onDelete && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onDelete(item)}
                      aria-label={t("portfolio.deleteConfirmTitle")}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-red-600" />
                    </Button>
                  )}
                </div>
              )}
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
