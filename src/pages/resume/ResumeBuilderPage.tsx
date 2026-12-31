import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Award,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  Printer,
  Save,
  UserCircle,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  resumeService,
  type ResumeSnapshot,
  type ResumeTemplate,
} from "@/services/resume.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export default function ResumeBuilderPage() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { userId, email } = useAuth();
  const qc = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["my-resume-builder", userId],
    queryFn: () => resumeService.getMyResumeBuilderData(userId!, email ?? null),
    enabled: Boolean(userId),
  });

  const [form, setForm] = useState({
    template: "ats_classic" as ResumeTemplate,
    is_shareable: true,
    full_name_override: "",
    headline: "",
    summary: "",
    email_display: "",
    phone: "",
    location: "",
    linkedin_url: "",
    github_url: "",
    website_url: "",
    show_education: true,
    show_experience: true,
    show_skills: true,
    show_projects: true,
    show_certificates: true,
  });

  const [hydrated, setHydrated] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!data || hydrated) return;
    const s = data.snapshot;
    setForm({
      template: s.template,
      is_shareable: s.is_shareable,
      full_name_override: s.full_name,
      headline: s.headline,
      summary: s.summary,
      email_display: s.email_display,
      phone: s.phone,
      location: s.location,
      linkedin_url: s.linkedin_url,
      github_url: s.github_url,
      website_url: s.website_url,
      show_education: s.show_education,
      show_experience: s.show_experience,
      show_skills: s.show_skills,
      show_projects: s.show_projects,
      show_certificates: s.show_certificates,
    });
    setHydrated(true);
  }, [data, hydrated]);

  const saveMutation = useMutation({
    mutationFn: () => resumeService.saveMyResume(userId!, form),
    onSuccess: () => {
      setSavedBanner(t("cvBuilder.savedSuccess"));
      void qc.invalidateQueries({ queryKey: ["my-resume-builder", userId] });
    },
  });

  if (isLoading) return <LoadingSpinner />;
  if (error || !data) {
    return (
      <div className="container py-10">
        <ErrorState
          message={error instanceof Error ? error.message : t("status.errorGeneric")}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const liveSnapshot: ResumeSnapshot = {
    ...data.snapshot,
    template: form.template,
    is_shareable: form.is_shareable,
    full_name: form.full_name_override || data.snapshot.full_name,
    headline: form.headline,
    summary: form.summary,
    email_display: form.email_display,
    phone: form.phone,
    location: form.location,
    linkedin_url: form.linkedin_url,
    github_url: form.github_url,
    website_url: form.website_url,
    show_education: form.show_education,
    show_experience: form.show_experience,
    show_skills: form.show_skills,
    show_projects: form.show_projects,
    show_certificates: form.show_certificates,
  };

  const shareToken = data.saved?.share_token || data.snapshot.share_token;
  const shareUrl = shareToken ? resumeService.buildShareUrl(shareToken) : "";

  const handleCopyShareUrl = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const accentBorder =
    form.template === "modern_executive"
      ? "border-[#152C4A]"
      : form.template === "tech_clean"
        ? "border-brand-teal"
        : "border-slate-900";

  return (
    <div>
      <PageHeader
        eyebrow={t("cvBuilder.eyebrow")}
        title={t("cvBuilder.title")}
        description={t("cvBuilder.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => resumeService.printAtsPdf(liveSnapshot, isId)}
            >
              <Printer className="h-4 w-4" />
              {t("cvBuilder.exportPdfButton")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="navy"
              disabled={saveMutation.isPending}
              onClick={() => void saveMutation.mutateAsync()}
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {t("cvBuilder.saveButton")}
            </Button>
          </div>
        }
      />

      <div className="container space-y-6 py-8">
        {savedBanner && (
          <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{savedBanner}</span>
          </div>
        )}

        <div className="grid gap-6 xl:grid-cols-12">
          {/* LEFT: CONFIGURATION FORM */}
          <div className="space-y-5 xl:col-span-5">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <FileText className="h-4 w-4 text-brand-teal" />
                  {t("cvBuilder.templateTitle")}
                </CardTitle>
                <CardDescription>{t("cvBuilder.templateDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-2">
                {(["ats_classic", "modern_executive", "tech_clean"] as const).map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, template: tpl }))}
                    className={cn(
                      "rounded-xl border p-2.5 text-center text-xs font-semibold transition",
                      form.template === tpl
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "border-border bg-white text-brand-ink hover:border-brand-navy/40 dark:bg-slate-900",
                    )}
                  >
                    {t(`cvBuilder.templates.${tpl}`)}
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("cvBuilder.personalSectionTitle")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <div className="space-y-1">
                  <Label>{t("cvBuilder.fullNameLabel")}</Label>
                  <Input
                    value={form.full_name_override}
                    onChange={(e) => setForm((p) => ({ ...p, full_name_override: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t("cvBuilder.headlineLabel")}</Label>
                  <Input
                    value={form.headline}
                    onChange={(e) => setForm((p) => ({ ...p, headline: e.target.value }))}
                    placeholder={t("cvBuilder.headlinePlaceholder")}
                  />
                </div>
                <div className="space-y-1">
                  <Label>{t("cvBuilder.summaryLabel")}</Label>
                  <Textarea
                    rows={4}
                    value={form.summary}
                    onChange={(e) => setForm((p) => ({ ...p, summary: e.target.value }))}
                    placeholder={t("cvBuilder.summaryPlaceholder")}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>{t("cvBuilder.emailLabel")}</Label>
                    <Input
                      value={form.email_display}
                      onChange={(e) => setForm((p) => ({ ...p, email_display: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{t("cvBuilder.phoneLabel")}</Label>
                    <Input
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+62 812-xxxx-xxxx"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label>{t("cvBuilder.locationLabel")}</Label>
                  <Input
                    value={form.location}
                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>LinkedIn URL</Label>
                    <Input
                      value={form.linkedin_url}
                      onChange={(e) => setForm((p) => ({ ...p, linkedin_url: e.target.value }))}
                      placeholder="https://linkedin.com/in/..."
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>GitHub / Portfolio</Label>
                    <Input
                      value={form.github_url}
                      onChange={(e) => setForm((p) => ({ ...p, github_url: e.target.value }))}
                      placeholder="https://github.com/..."
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{t("cvBuilder.sectionsToggleTitle")}</CardTitle>
                  <CardDescription className="text-xs">
                    {t("cvBuilder.sectionsSyncHint")}
                  </CardDescription>
                </div>
                <Button size="sm" variant="outline" asChild>
                  <Link to="/dashboard/profile">
                    <UserCircle className="h-3.5 w-3.5" />
                    {t("nav.profile")}
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="space-y-2.5 text-sm">
                {(
                  [
                    ["show_experience", t("cvBuilder.sectionExperience"), liveSnapshot.experiences.length],
                    ["show_education", t("cvBuilder.sectionEducation"), liveSnapshot.educations.length],
                    ["show_skills", t("cvBuilder.sectionSkills"), liveSnapshot.skills.length],
                    ["show_projects", t("cvBuilder.sectionProjects"), liveSnapshot.projects.length],
                    ["show_certificates", t("cvBuilder.sectionCertificates"), liveSnapshot.certificates.length],
                  ] as const
                ).map(([field, label, count]) => (
                  <label
                    key={field}
                    className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
                  >
                    <span className="flex items-center gap-2 font-medium text-brand-ink">
                      <input
                        type="checkbox"
                        checked={form[field]}
                        onChange={(e) => setForm((p) => ({ ...p, [field]: e.target.checked }))}
                      />
                      {label}
                    </span>
                    <Badge variant="outline">{count}</Badge>
                  </label>
                ))}

                <label className="mt-2 flex items-center justify-between rounded-lg border border-brand-teal/30 bg-brand-teal/5 px-3 py-2.5">
                  <span className="flex items-center gap-2 text-xs font-semibold text-brand-navy">
                    <input
                      type="checkbox"
                      checked={form.is_shareable}
                      onChange={(e) => setForm((p) => ({ ...p, is_shareable: e.target.checked }))}
                    />
                    {t("cvBuilder.shareableToggleLabel")}
                  </span>
                </label>

                {shareUrl && form.is_shareable && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => void handleCopyShareUrl()}
                    >
                      {copiedLink ? (
                        <Check className="h-3.5 w-3.5 text-brand-teal" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedLink ? t("certificates.linkCopied") : t("cvBuilder.copyShareLink")}
                    </Button>
                    <Button type="button" size="sm" variant="outline" asChild>
                      <Link to={`/cv/${encodeURIComponent(shareToken)}`} target="_blank">
                        <ExternalLink className="h-3.5 w-3.5" />
                        {t("cvBuilder.openPublicCv")}
                      </Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT: LIVE A4 ATS PREVIEW */}
          <div className="xl:col-span-7">
            <Card className="overflow-hidden border-2 border-border bg-white text-slate-900 shadow-card">
              <div
                className={cn(
                  "space-y-5 p-6 sm:p-10",
                  form.template === "ats_classic" ? "font-serif" : "font-sans",
                )}
              >
                {/* Header */}
                <div className={cn("border-b-2 pb-4", accentBorder)}>
                  <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    {liveSnapshot.full_name}
                  </h2>
                  {liveSnapshot.headline && (
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {liveSnapshot.headline}
                    </p>
                  )}
                  <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                    {[
                      liveSnapshot.location,
                      liveSnapshot.email_display,
                      liveSnapshot.phone,
                      liveSnapshot.linkedin_url,
                      liveSnapshot.github_url,
                    ]
                      .filter(Boolean)
                      .map((v, i) => (
                        <span key={i}>{v}</span>
                      ))}
                  </p>
                </div>

                {/* Summary */}
                {liveSnapshot.summary && (
                  <section className="space-y-1.5">
                    <h3 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                      {t("cvBuilder.summaryLabel")}
                    </h3>
                    <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">
                      {liveSnapshot.summary}
                    </p>
                  </section>
                )}

                {/* Experience */}
                {form.show_experience && liveSnapshot.experiences.length > 0 && (
                  <section className="space-y-2.5">
                    <h3 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                      {t("cvBuilder.sectionExperience")}
                    </h3>
                    {liveSnapshot.experiences.map((ex, idx) => (
                      <div key={idx} className="space-y-0.5 text-xs">
                        <div className="flex flex-wrap justify-between gap-2 font-bold text-slate-900">
                          <span>
                            {ex.title} — {ex.company}
                          </span>
                          <span className="font-medium text-slate-600">{ex.period}</span>
                        </div>
                        {ex.description && (
                          <p className="whitespace-pre-line text-slate-700">{ex.description}</p>
                        )}
                      </div>
                    ))}
                  </section>
                )}

                {/* Education */}
                {form.show_education && liveSnapshot.educations.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                      {t("cvBuilder.sectionEducation")}
                    </h3>
                    {liveSnapshot.educations.map((ed, idx) => (
                      <div key={idx} className="flex flex-wrap justify-between gap-2 text-xs">
                        <div>
                          <p className="font-bold text-slate-900">{ed.school}</p>
                          <p className="text-slate-600">
                            {ed.degree} {ed.field ? `— ${ed.field}` : ""}
                          </p>
                        </div>
                        <span className="text-slate-600">{ed.year}</span>
                      </div>
                    ))}
                  </section>
                )}

                {/* Skills */}
                {form.show_skills && liveSnapshot.skills.length > 0 && (
                  <section className="space-y-1.5">
                    <h3 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                      {t("cvBuilder.sectionSkills")}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-700">
                      {liveSnapshot.skills.join(" • ")}
                    </p>
                  </section>
                )}

                {/* Projects */}
                {form.show_projects && liveSnapshot.projects.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                      {t("cvBuilder.sectionProjects")}
                    </h3>
                    {liveSnapshot.projects.map((pr, idx) => (
                      <div key={idx} className="space-y-0.5 text-xs">
                        <div className="flex flex-wrap justify-between gap-2 font-bold text-slate-900">
                          <span>{pr.title}</span>
                          <span className="font-normal text-slate-500">{pr.category}</span>
                        </div>
                        {pr.description && <p className="text-slate-700">{pr.description}</p>}
                      </div>
                    ))}
                  </section>
                )}

                {/* Certificates */}
                {form.show_certificates && liveSnapshot.certificates.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="border-b border-slate-300 pb-1 text-xs font-extrabold uppercase tracking-wider text-slate-900">
                      {t("cvBuilder.sectionCertificates")}
                    </h3>
                    {liveSnapshot.certificates.map((c) => (
                      <div
                        key={c.certificate_number}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                          <Award className="h-3.5 w-3.5 text-[#0d9488]" />
                          {isId ? c.title_id : c.title_en}
                          {c.score_percentage != null && ` (${Math.round(Number(c.score_percentage))}%)`}
                        </span>
                        <span className="font-mono text-[11px] text-slate-600">
                          {c.certificate_number}
                        </span>
                      </div>
                    ))}
                  </section>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
