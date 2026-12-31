import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  FolderKanban,
  Globe,
  Loader2,
  Lock,
  Plus,
  Printer,
  Save,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useDeletePortfolioItem,
  useMyPortfolio,
  useSavePortfolioItem,
  useSavePortfolioProfile,
} from "@/hooks/usePortfolio";
import {
  SLUG_REGEX,
  type PortfolioItemRow,
  type PortfolioTemplate,
} from "@/services/portfolio.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PortfolioPreview } from "@/components/portfolio/PortfolioPreview";
import {
  ProjectGallery,
  type GalleryProjectItem,
} from "@/components/portfolio/ProjectGallery";
import { CertificateCard } from "@/components/portfolio/CertificateCard";
import { PortfolioItemDialog } from "@/components/portfolio/PortfolioItemDialog";

const optionalUrl = (message: string) =>
  z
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
      { message },
    );

export default function PortfolioEditorPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading, error, refetch } = useMyPortfolio(userId ?? undefined);
  const saveProfileMutation = useSavePortfolioProfile(userId ?? undefined);
  const saveItemMutation = useSavePortfolioItem(userId ?? undefined);
  const deleteItemMutation = useDeletePortfolioItem(userId ?? undefined);

  const [activeTab, setActiveTab] = useState<"editor" | "preview">("editor");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PortfolioItemRow | null>(null);
  const [deletingItem, setDeletingItem] = useState<PortfolioItemRow | null>(null);

  const schema = z
    .object({
      headline: z.string().trim().max(160),
      professionalSummary: z.string().trim().max(2500),
      skillsInput: z.string(),
      template: z.enum(["modern", "developer", "designer", "business"]),
      isPublic: z.boolean(),
      openToWork: z.boolean(),
      publicSlug: z
        .string()
        .trim()
        .toLowerCase()
        .refine((val) => !val || SLUG_REGEX.test(val), {
          message: t("portfolio.slugInvalidError"),
        }),
      contactEmail: z
        .string()
        .trim()
        .refine((val) => !val || z.string().email().safeParse(val).success, {
          message: t("portfolio.invalidEmailError"),
        }),
      website: optionalUrl(t("portfolio.invalidUrlError")),
      github: optionalUrl(t("portfolio.invalidUrlError")),
      linkedin: optionalUrl(t("portfolio.invalidUrlError")),
      instagram: optionalUrl(t("portfolio.invalidUrlError")),
    })
    .refine((vals) => !vals.isPublic || vals.publicSlug.length >= 3, {
      path: ["publicSlug"],
      message: t("portfolio.slugRequiredForPublic"),
    });

  type FormValues = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      headline: "",
      professionalSummary: "",
      skillsInput: "",
      template: "modern",
      isPublic: false,
      openToWork: false,
      publicSlug: "",
      contactEmail: "",
      website: "",
      github: "",
      linkedin: "",
      instagram: "",
    },
  });

  useEffect(() => {
    if (!data) return;
    reset({
      headline: data.portfolio?.headline ?? "",
      professionalSummary: data.portfolio?.professional_summary ?? "",
      skillsInput: data.social.skills.join(", "),
      template: data.social.template,
      isPublic: data.portfolio?.is_public ?? false,
      openToWork: data.portfolio?.open_to_work ?? false,
      publicSlug: data.portfolio?.public_slug ?? data.owner.username ?? "",
      contactEmail: data.portfolio?.contact_email ?? "",
      website: data.social.website,
      github: data.social.github,
      linkedin: data.social.linkedin,
      instagram: data.social.instagram,
    });
  }, [data, reset]);

  const liveValues = watch();

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }
  if (!data || !userId) {
    return <ErrorState message={t("status.errorGeneric")} />;
  }

  const savedSlug = data.portfolio?.public_slug ?? null;
  const savedIsPublic = Boolean(data.portfolio?.is_public && savedSlug);
  const publicUrl =
    savedSlug && typeof window !== "undefined"
      ? `${window.location.origin}/portfolio/${savedSlug}`
      : "";

  const handleCopyLink = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const onSaveProfile = async (values: FormValues) => {
    setBanner(null);
    const skills = values.skillsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      await saveProfileMutation.mutateAsync({
        headline: values.headline,
        professional_summary: values.professionalSummary,
        public_slug: values.publicSlug || null,
        is_public: values.isPublic,
        open_to_work: values.isPublic && values.openToWork,
        contact_email: values.contactEmail || null,
        social_links: {
          website: values.website,
          github: values.github,
          linkedin: values.linkedin,
          instagram: values.instagram,
          skills,
          template: values.template as PortfolioTemplate,
        },
      });
      setBanner({ type: "success", text: t("portfolio.saveSuccess") });
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("status.errorGeneric");
      setBanner({
        type: "error",
        text: msg === "SLUG_TAKEN" ? t("portfolio.slugTakenError") : msg,
      });
    }
  };

  const handleOpenAddProject = () => {
    setEditingItem(null);
    setItemDialogOpen(true);
  };

  const handleOpenEditProject = (item: GalleryProjectItem) => {
    const full = data.items.find((i) => i.id === item.id) ?? null;
    setEditingItem(full);
    setItemDialogOpen(true);
  };

  const handleSaveProject = async (payload: {
    itemId?: string;
    title: string;
    description: string;
    category: string;
    image_url: string | null;
    external_url: string | null;
    skills: string[];
    is_public: boolean;
  }) => {
    setBanner(null);
    await saveItemMutation.mutateAsync(payload);
    setBanner({ type: "success", text: t("portfolio.projectSaved") });
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setBanner(null);
    await deleteItemMutation.mutateAsync(deletingItem.id);
    setDeletingItem(null);
    setBanner({ type: "success", text: t("portfolio.projectDeleted") });
  };

  const liveSkills = liveValues.skillsInput
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const publicPreviewItems = data.items.filter((i) => i.is_public);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("portfolio.eyebrow")}
        title={t("portfolio.title")}
        description={t("portfolio.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={savedIsPublic ? "teal" : "warning"}>
              {savedIsPublic ? (
                <>
                  <Globe className="h-3 w-3" />
                  {t("portfolio.statusPublic")}
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  {t("portfolio.statusPrivate")}
                </>
              )}
            </Badge>
            {savedIsPublic && savedSlug && (
              <>
                <Button type="button" size="sm" variant="outline" onClick={handleCopyLink}>
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-brand-teal" />
                      {t("portfolio.linkCopied")}
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      {t("portfolio.copyLinkButton")}
                    </>
                  )}
                </Button>
                <Button asChild size="sm">
                  <a
                    href={`/portfolio/${savedSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {t("portfolio.openPublicButton")}
                  </a>
                </Button>
              </>
            )}
          </div>
        }
      />

      {/* Mode Switch Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={activeTab === "editor" ? "default" : "outline"}
            onClick={() => setActiveTab("editor")}
          >
            {t("portfolio.tabEditor")}
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === "preview" ? "default" : "outline"}
            onClick={() => setActiveTab("preview")}
          >
            <Eye className="h-4 w-4" />
            {t("portfolio.tabPreview")}
          </Button>
        </div>

        {activeTab === "preview" && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => window.print()}
            className="print:hidden"
          >
            <Printer className="h-4 w-4" />
            {t("portfolio.printPdfButton")}
          </Button>
        )}
      </div>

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

      {activeTab === "preview" ? (
        <PortfolioPreview
          fullName={data.owner.full_name}
          avatarUrl={data.owner.avatar_url}
          location={data.owner.location}
          headline={liveValues.headline}
          summary={liveValues.professionalSummary}
          contactEmail={liveValues.contactEmail || null}
          social={{
            website: liveValues.website,
            github: liveValues.github,
            linkedin: liveValues.linkedin,
            instagram: liveValues.instagram,
            skills: liveSkills,
            template: liveValues.template,
          }}
          items={publicPreviewItems}
        />
      ) : (
        <div className="space-y-6">
          {/* Profile & Privacy Settings Form */}
          <form onSubmit={handleSubmit(onSaveProfile)} className="grid gap-6 lg:grid-cols-2" noValidate>
            <Card>
              <CardHeader>
                <CardTitle>{t("portfolio.profileSectionTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="headline">{t("portfolio.headlineLabel")}</Label>
                  <Input
                    id="headline"
                    placeholder={t("portfolio.headlinePlaceholder")}
                    {...register("headline")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="summary">{t("portfolio.summaryLabel")}</Label>
                  <Textarea
                    id="summary"
                    rows={5}
                    placeholder={t("portfolio.summaryPlaceholder")}
                    {...register("professionalSummary")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="skillsInput">{t("portfolio.skillsLabel")}</Label>
                  <Input
                    id="skillsInput"
                    placeholder={t("portfolio.skillsPlaceholder")}
                    {...register("skillsInput")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="template">{t("portfolio.templateLabel")}</Label>
                  <select
                    id="template"
                    className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm text-brand-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    {...register("template")}
                  >
                    <option value="modern">{t("portfolio.templates.modern")}</option>
                    <option value="developer">{t("portfolio.templates.developer")}</option>
                    <option value="designer">{t("portfolio.templates.designer")}</option>
                    <option value="business">{t("portfolio.templates.business")}</option>
                  </select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("portfolio.privacySectionTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <label className="flex items-start gap-3 rounded-xl border border-border bg-slate-50 p-3.5 text-sm">
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 rounded border-border text-primary focus:ring-primary"
                    {...register("isPublic")}
                  />
                  <div>
                    <p className="font-semibold text-brand-ink">
                      {t("portfolio.publicToggleLabel")}
                    </p>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      {t("portfolio.publicToggleHint")}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-sm ${
                    liveValues.isPublic
                      ? "border-brand-teal/30 bg-brand-teal/5"
                      : "border-border bg-slate-50 opacity-60"
                  }`}
                >
                  <input
                    type="checkbox"
                    disabled={!liveValues.isPublic}
                    className="mt-1 h-4 w-4 rounded border-border text-brand-teal focus:ring-brand-teal"
                    {...register("openToWork")}
                  />
                  <div>
                    <p className="font-semibold text-brand-ink">
                      {t("portfolio.openToWorkLabel")}
                    </p>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      {t("portfolio.openToWorkHint")}
                    </p>
                  </div>
                </label>

                <div className="space-y-1.5">
                  <Label htmlFor="publicSlug">{t("portfolio.slugLabel")}</Label>
                  <div className="flex items-center rounded-lg border border-border bg-slate-50 px-3">
                    <span className="shrink-0 text-xs font-medium text-brand-muted">
                      /portfolio/
                    </span>
                    <input
                      id="publicSlug"
                      type="text"
                      placeholder={t("portfolio.slugPlaceholder")}
                      className="h-10 w-full bg-transparent pl-1 text-sm text-brand-ink focus:outline-none"
                      {...register("publicSlug")}
                    />
                  </div>
                  <p className="text-xs text-brand-muted">{t("portfolio.slugHint")}</p>
                  {errors.publicSlug && (
                    <p className="text-xs text-red-600">{errors.publicSlug.message}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contactEmail">{t("portfolio.contactEmailLabel")}</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    placeholder={t("portfolio.contactEmailPlaceholder")}
                    {...register("contactEmail")}
                  />
                  {errors.contactEmail && (
                    <p className="text-xs text-red-600">{errors.contactEmail.message}</p>
                  )}
                </div>

                <div className="space-y-3 border-t border-border pt-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-brand-navy">
                    {t("portfolio.socialLinksTitle")}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="website" className="text-xs">
                        {t("portfolio.websiteLabel")}
                      </Label>
                      <Input id="website" placeholder="https://..." {...register("website")} />
                      {errors.website && (
                        <p className="text-xs text-red-600">{errors.website.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="github" className="text-xs">
                        {t("portfolio.githubLabel")}
                      </Label>
                      <Input
                        id="github"
                        placeholder="https://github.com/..."
                        {...register("github")}
                      />
                      {errors.github && (
                        <p className="text-xs text-red-600">{errors.github.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="linkedin" className="text-xs">
                        {t("portfolio.linkedinLabel")}
                      </Label>
                      <Input
                        id="linkedin"
                        placeholder="https://linkedin.com/in/..."
                        {...register("linkedin")}
                      />
                      {errors.linkedin && (
                        <p className="text-xs text-red-600">{errors.linkedin.message}</p>
                      )}
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="instagram" className="text-xs">
                        {t("portfolio.instagramLabel")}
                      </Label>
                      <Input id="instagram" placeholder="https://..." {...register("instagram")} />
                      {errors.instagram && (
                        <p className="text-xs text-red-600">{errors.instagram.message}</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button type="submit" disabled={saveProfileMutation.isPending}>
                    {saveProfileMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {t("portfolio.savingProfile")}
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        {t("portfolio.saveProfileButton")}
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </form>

          {/* Portfolio Projects CRUD */}
          <Card>
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
              <CardTitle>{t("portfolio.projectsSectionTitle")}</CardTitle>
              <Button type="button" size="sm" onClick={handleOpenAddProject}>
                <Plus className="h-4 w-4" />
                {t("portfolio.addProjectButton")}
              </Button>
            </CardHeader>
            <CardContent>
              {data.items.length === 0 ? (
                <EmptyState
                  icon={<FolderKanban className="h-6 w-6" />}
                  title={t("portfolio.emptyProjectsTitle")}
                  description={t("portfolio.emptyProjectsDesc")}
                  action={
                    <Button type="button" size="sm" onClick={handleOpenAddProject}>
                      <Plus className="h-4 w-4" />
                      {t("portfolio.addProjectButton")}
                    </Button>
                  }
                />
              ) : (
                <ProjectGallery
                  items={data.items}
                  editable
                  onEdit={handleOpenEditProject}
                  onDelete={(item) => {
                    const full = data.items.find((i) => i.id === item.id) ?? null;
                    setDeletingItem(full);
                  }}
                />
              )}
            </CardContent>
          </Card>

          {/* Verified Certificates Gallery */}
          <Card>
            <CardHeader>
              <CardTitle>{t("portfolio.certificatesSectionTitle")}</CardTitle>
            </CardHeader>
            <CardContent>
              {data.certificates.length === 0 ? (
                <EmptyState
                  icon={<Award className="h-6 w-6" />}
                  title={t("portfolio.emptyCertificatesTitle")}
                  description={t("portfolio.emptyCertificatesDesc")}
                />
              ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {data.certificates.map((cert) => (
                    <CertificateCard
                      key={cert.id}
                      certificate={cert}
                      holderName={data.owner.full_name}
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Add/Edit Project Modal */}
      <PortfolioItemDialog
        open={itemDialogOpen}
        onOpenChange={setItemDialogOpen}
        userId={userId}
        initialItem={editingItem}
        onSave={handleSaveProject}
        isSaving={saveItemMutation.isPending}
      />

      {/* Delete Project Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => {
          if (!open) setDeletingItem(null);
        }}
        title={t("portfolio.deleteConfirmTitle")}
        description={t("portfolio.deleteConfirmDesc")}
        destructive
        loading={deleteItemMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
