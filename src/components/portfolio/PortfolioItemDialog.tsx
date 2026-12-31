import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { ImagePlus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  parseStringArray,
  portfolioService,
  type PortfolioItemRow,
} from "@/services/portfolio.service";

interface PortfolioItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  initialItem?: PortfolioItemRow | null;
  onSave: (payload: {
    itemId?: string;
    title: string;
    description: string;
    category: string;
    image_url: string | null;
    external_url: string | null;
    skills: string[];
    is_public: boolean;
  }) => Promise<void>;
  isSaving: boolean;
}

const CATEGORIES = [
  "technology",
  "design",
  "marketing",
  "communication",
  "business",
  "finance",
  "data",
];

export function PortfolioItemDialog({
  open,
  onOpenChange,
  userId,
  initialItem,
  onSave,
  isSaving,
}: PortfolioItemDialogProps) {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(initialItem?.image_url ?? null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const schema = z.object({
    title: z.string().trim().min(3, t("validation.required")),
    description: z.string().trim().min(10, t("validation.required")),
    category: z.string().trim().min(1),
    externalUrl: z
      .string()
      .trim()
      .refine(
        (val) => {
          if (!val) return true;
          try {
            const parsed = new URL(val);
            return parsed.protocol === "http:" || parsed.protocol === "https:";
          } catch {
            return false;
          }
        },
        { message: t("portfolio.invalidUrlError") },
      ),
    skillsInput: z.string(),
    isPublic: z.boolean(),
  });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: initialItem?.title ?? "",
      description: initialItem?.description ?? "",
      category: initialItem?.category ?? "technology",
      externalUrl: initialItem?.external_url ?? "",
      skillsInput: initialItem ? parseStringArray(initialItem.skills).join(", ") : "",
      isPublic: initialItem?.is_public ?? true,
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: initialItem?.title ?? "",
        description: initialItem?.description ?? "",
        category: initialItem?.category ?? "technology",
        externalUrl: initialItem?.external_url ?? "",
        skillsInput: initialItem ? parseStringArray(initialItem.skills).join(", ") : "",
        isPublic: initialItem?.is_public ?? true,
      });
      setImageUrl(initialItem?.image_url ?? null);
      setUploadError(null);
    }
  }, [open, initialItem, reset]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const publicUrl = await portfolioService.uploadPortfolioImage(userId, file);
      setImageUrl(publicUrl);
    } catch {
      setUploadError(t("portfolio.imageError"));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onSubmit = async (values: FormValues) => {
    const skills = values.skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    await onSave({
      itemId: initialItem?.id,
      title: values.title,
      description: values.description,
      category: values.category,
      image_url: imageUrl,
      external_url: values.externalUrl || null,
      skills,
      is_public: values.isPublic,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogTitle className="text-lg font-bold text-brand-navy">
          {initialItem ? t("portfolio.editProjectTitle") : t("portfolio.addProjectTitle")}
        </DialogTitle>
        <DialogDescription className="text-xs text-brand-muted">
          {t("portfolio.subtitle")}
        </DialogDescription>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="item-title">{t("portfolio.projectTitleLabel")}</Label>
            <Input
              id="item-title"
              placeholder={t("portfolio.projectTitlePlaceholder")}
              {...register("title")}
            />
            {errors.title && <p className="text-xs text-red-600">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-category">{t("portfolio.projectCategoryLabel")}</Label>
            <select
              id="item-category"
              className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-brand-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              {...register("category")}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t(`learning.categories.${cat}`, { defaultValue: cat })}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-desc">{t("portfolio.projectDescLabel")}</Label>
            <Textarea
              id="item-desc"
              rows={4}
              placeholder={t("portfolio.projectDescPlaceholder")}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-red-600">{errors.description.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-url">{t("portfolio.projectUrlLabel")}</Label>
            <Input
              id="item-url"
              type="url"
              placeholder="https://..."
              {...register("externalUrl")}
            />
            {errors.externalUrl && (
              <p className="text-xs text-red-600">{errors.externalUrl.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="item-skills">{t("portfolio.projectSkillsLabel")}</Label>
            <Input
              id="item-skills"
              placeholder={t("portfolio.projectSkillsPlaceholder")}
              {...register("skillsInput")}
            />
          </div>

          {/* Optional Cover Image Upload */}
          <div className="space-y-2">
            <Label>{t("portfolio.projectImageLabel")}</Label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleImageUpload}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t("portfolio.uploadingImage")}
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-4 w-4" />
                    {t("portfolio.uploadImageButton")}
                  </>
                )}
              </Button>
              {imageUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setImageUrl(null)}
                >
                  {t("projects.removeFile")}
                </Button>
              )}
            </div>
            {uploadError && <p className="text-xs text-red-600">{uploadError}</p>}
            {imageUrl && (
              <img
                src={imageUrl}
                alt="Preview"
                loading="lazy"
                decoding="async"
                className="aspect-video w-full rounded-lg border border-border object-cover"
              />
            )}
          </div>

          <label className="flex items-center gap-2.5 text-sm text-brand-ink">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
              {...register("isPublic")}
            />
            <span>{t("portfolio.projectPublicLabel")}</span>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              {t("actions.cancel")}
            </Button>
            <Button type="submit" disabled={isSaving || uploading}>
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t("status.loading")}
                </>
              ) : (
                t("actions.save")
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
