import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  FolderKanban,
  Loader2,
  MessageSquare,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useCompanyApplications,
  useCompanyJobs,
  useCompanyMutations,
  useMyCompany,
} from "@/hooks/useCompany";
import {
  companyService,
  type ApplicantVerifiedSummary,
  type CertificateVerificationResult,
  type CompanyApplicationItem,
} from "@/services/company.service";
import { chatService } from "@/services/chat.service";
import { useLanguage } from "@/hooks/useLanguage";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const STATUS_OPTIONS = [
  "submitted",
  "reviewed",
  "shortlisted",
  "interview",
  "offered",
  "rejected",
] as const;

export default function CompanyApplicantsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const { userId } = useAuth();
  const [openingChatId, setOpeningChatId] = useState<string | null>(null);
  const { data: company, isLoading: compLoading } = useMyCompany(userId ?? undefined);
  const { data: jobs = [] } = useCompanyJobs(company?.id);
  const {
    data: applications = [],
    isLoading: appsLoading,
    error,
    refetch,
  } = useCompanyApplications(company?.id);
  const { updateApplicationStatus } = useCompanyMutations(userId ?? undefined, company?.id);

  const [searchQuery, setSearchQuery] = useState("");
  const [jobFilter, setJobFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Applicant inspection & status update dialog
  const [selectedApp, setSelectedApp] = useState<CompanyApplicationItem | null>(null);
  const [summary, setSummary] = useState<ApplicantVerifiedSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [statusForm, setStatusForm] = useState({
    status: "reviewed" as (typeof STATUS_OPTIONS)[number],
    companyNotes: "",
    interviewScheduledAt: "",
    interviewLink: "",
  });

  // Certificate code verifier
  const [certCode, setCertCode] = useState("");
  const [certResult, setCertResult] = useState<CertificateVerificationResult | null>(null);
  const [verifyingCert, setVerifyingCert] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((a) => {
      if (jobFilter !== "all" && a.job_id !== jobFilter) return false;
      if (statusFilter !== "all" && a.status !== statusFilter) return false;
      if (q) {
        return (
          a.applicant_name.toLowerCase().includes(q) ||
          a.job_title.toLowerCase().includes(q) ||
          a.applicant_location.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [applications, searchQuery, jobFilter, statusFilter]);

  if (compLoading || appsLoading) return <LoadingSpinner />;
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

  const openReview = async (app: CompanyApplicationItem) => {
    setSelectedApp(app);
    setSummary(null);
    setStatusForm({
      status:
        app.status === "withdrawn"
          ? "reviewed"
          : (app.status as (typeof STATUS_OPTIONS)[number]),
      companyNotes: app.company_notes ?? "",
      interviewScheduledAt: app.interview_scheduled_at
        ? app.interview_scheduled_at.slice(0, 16)
        : "",
      interviewLink: app.interview_link ?? "",
    });
    setLoadingSummary(true);
    try {
      const res = await companyService.getApplicantVerifiedSummary(app.id);
      setSummary(res);
    } catch {
      setSummary(null);
    } finally {
      setLoadingSummary(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp) return;
    setBanner(null);
    try {
      await updateApplicationStatus.mutateAsync({
        applicationId: selectedApp.id,
        status: statusForm.status,
        companyNotes: statusForm.companyNotes || null,
        interviewScheduledAt: statusForm.interviewScheduledAt
          ? new Date(statusForm.interviewScheduledAt).toISOString()
          : null,
        interviewLink: statusForm.interviewLink || null,
      });
      setSelectedApp(null);
      setBanner({ type: "success", text: t("company.applicationUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleVerifyCert = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certCode.trim()) return;
    setVerifyingCert(true);
    try {
      const res = await companyService.verifyCertificateCode(certCode);
      setCertResult(res);
    } catch {
      setCertResult({ valid: false });
    } finally {
      setVerifyingCert(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("company.eyebrow")}
        title={t("company.applicantsTitle")}
        description={t("company.applicantsSubtitle")}
      />

      <div className="container space-y-6 py-8">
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

        {/* Certificate Verification Tool */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-brand-teal" />
              {t("company.certVerifierTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <form onSubmit={handleVerifyCert} className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                <Input
                  value={certCode}
                  onChange={(e) => setCertCode(e.target.value)}
                  placeholder={t("company.certVerifierPlaceholder")}
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="navy" disabled={verifyingCert}>
                {verifyingCert && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("company.verifyCertButton")}
              </Button>
            </form>
            {certResult && (
              <div
                className={
                  certResult.valid
                    ? "rounded-xl border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900"
                    : "rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                }
              >
                {certResult.valid ? (
                  <p>
                    <strong>{t("company.certValid")}</strong> — {certResult.holder_name} ·{" "}
                    {language === "id" ? certResult.course_title_id : certResult.course_title_en} (
                    {certResult.certificate_number})
                  </p>
                ) : (
                  <p>{t("company.certInvalid")}</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("company.searchApplicantPlaceholder")}
              className="pl-9"
            />
          </div>
          <select
            value={jobFilter}
            onChange={(e) => setJobFilter(e.target.value)}
            className="h-10 rounded-lg border border-input bg-white px-3 text-sm"
          >
            <option value="all">{t("company.allJobsFilter")}</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-input bg-white px-3 text-sm"
          >
            <option value="all">{t("company.allStatusesFilter")}</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {t(`careerCenter.appStatus.${s}`)}
              </option>
            ))}
            <option value="withdrawn">{t("careerCenter.appStatus.withdrawn")}</option>
          </select>
        </div>

        {/* Applicants List */}
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Users className="mx-auto h-10 w-10 text-brand-muted" />
              <p className="mt-3 text-sm text-brand-muted">{t("company.noApplicantsYet")}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((app) => (
              <Card key={app.id}>
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-brand-ink">{app.applicant_name}</p>
                      <Badge variant="navy">{app.job_title}</Badge>
                      <Badge
                        variant={
                          app.status === "offered"
                            ? "teal"
                            : app.status === "rejected" || app.status === "withdrawn"
                              ? "destructive"
                              : app.status === "interview" || app.status === "shortlisted"
                                ? "purple"
                                : "outline"
                        }
                      >
                        {t(`careerCenter.appStatus.${app.status}`)}
                      </Badge>
                    </div>
                    {app.cover_note && (
                      <p className="line-clamp-2 text-xs text-brand-muted">{app.cover_note}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-brand-muted">
                      <span>{new Date(app.created_at).toLocaleDateString()}</span>
                      {app.portfolio_slug_snapshot && (
                        <a
                          href={`/portfolio/${app.portfolio_slug_snapshot}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-brand-teal hover:underline"
                        >
                          /portfolio/{app.portfolio_slug_snapshot}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button
                      variant="navy"
                      size="sm"
                      disabled={openingChatId === app.id}
                      onClick={async () => {
                        setOpeningChatId(app.id);
                        try {
                          const threadId = await chatService.openRecruitmentChat(app.id);
                          navigate(`/company/messages?thread=${encodeURIComponent(threadId)}`);
                        } finally {
                          setOpeningChatId(null);
                        }
                      }}
                    >
                      {openingChatId === app.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <MessageSquare className="h-3.5 w-3.5" />
                      )}
                      {t("chat.chatApplicantButton")}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => void openReview(app)}>
                      {t("company.reviewApplicant")}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Review Applicant Modal */}
      <Dialog open={Boolean(selectedApp)} onOpenChange={(open) => !open && setSelectedApp(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogTitle>{selectedApp?.applicant_name}</DialogTitle>
          <DialogDescription>{selectedApp?.job_title}</DialogDescription>

          {loadingSummary ? (
            <LoadingSpinner />
          ) : (
            <div className="mt-4 space-y-5">
              {/* Privacy-Safe Verified Summary */}
              {summary && (
                <div className="space-y-3 rounded-xl border border-border bg-brand-surface p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-brand-navy">{summary.full_name}</p>
                      <p className="text-brand-muted">
                        {summary.headline || summary.occupation || summary.experience_level}
                        {summary.location ? ` · ${summary.location}` : ""}
                      </p>
                    </div>
                    {summary.public_slug && (
                      <Button variant="outline" size="sm" asChild>
                        <a
                          href={`/portfolio/${summary.public_slug}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {t("portfolio.openPublicButton")}
                        </a>
                      </Button>
                    )}
                  </div>

                  {summary.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {summary.skills.map((sk) => (
                        <Badge key={sk} variant="outline">
                          {sk}
                        </Badge>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-4 pt-1 text-brand-ink">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <FolderKanban className="h-3.5 w-3.5 text-brand-teal" />
                      {t("company.approvedProjectsCount", { count: summary.approved_projects_count })}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Award className="h-3.5 w-3.5 text-brand-purple" />
                      {t("company.verifiedCertsCount", { count: summary.certificates.length })}
                    </span>
                  </div>

                  {summary.certificates.length > 0 && (
                    <div className="space-y-1.5 border-t border-border pt-2">
                      {summary.certificates.map((c) => (
                        <div
                          key={c.certificate_number}
                          className="flex flex-wrap items-center justify-between gap-2"
                        >
                          <span className="font-medium text-brand-navy">
                            {language === "id" ? c.course_title_id : c.course_title_en}
                          </span>
                          <Link
                            to={`/verify/${encodeURIComponent(c.verification_code)}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-brand-teal hover:underline"
                          >
                            {c.verification_code}
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}

                  {summary.educations.length > 0 && (
                    <div className="space-y-1 border-t border-border pt-2">
                      <p className="font-bold text-brand-navy">Pendidikan</p>
                      {summary.educations.map((ed, idx) => (
                        <p key={idx} className="text-brand-ink">
                          {ed.degree} {ed.field} — {ed.school} ({ed.year})
                        </p>
                      ))}
                    </div>
                  )}

                  {summary.experiences.length > 0 && (
                    <div className="space-y-1 border-t border-border pt-2">
                      <p className="font-bold text-brand-navy">Pengalaman</p>
                      {summary.experiences.map((ex, idx) => (
                        <p key={idx} className="text-brand-ink">
                          <strong>{ex.title}</strong> · {ex.company} ({ex.period})
                        </p>
                      ))}
                    </div>
                  )}

                  {summary.status_history.length > 0 && (
                    <div className="space-y-1 border-t border-border pt-2">
                      <p className="font-bold text-brand-navy">Riwayat Perubahan Status</p>
                      {summary.status_history.map((h, idx) => (
                        <div key={idx} className="flex flex-wrap justify-between gap-2 text-[11px] text-brand-muted">
                          <span>
                            {h.previous_status ? `${h.previous_status} → ` : ""}
                            <strong className="text-brand-ink">{h.new_status}</strong>
                            {h.notes ? ` (${h.notes})` : ""}
                          </span>
                          <span>{new Date(h.created_at).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {selectedApp?.cover_note && (
                <div className="space-y-1">
                  <Label>{t("careerCenter.coverNoteLabel")}</Label>
                  <p className="rounded-lg border border-border bg-white p-3 text-xs leading-relaxed text-brand-ink">
                    {selectedApp.cover_note}
                  </p>
                </div>
              )}

              {selectedApp?.resume_url && (
                <a
                  href={selectedApp.resume_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  {t("company.openResumeLink")}
                </a>
              )}

              {selectedApp?.status === "withdrawn" ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  {t("company.applicantWithdrawnNotice")}
                </p>
              ) : (
                <form onSubmit={handleUpdateStatus} className="space-y-3 border-t border-border pt-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>{t("company.updateStatusLabel")}</Label>
                      <select
                        value={statusForm.status}
                        onChange={(e) =>
                          setStatusForm({
                            ...statusForm,
                            status: e.target.value as (typeof STATUS_OPTIONS)[number],
                          })
                        }
                        className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {t(`careerCenter.appStatus.${s}`)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{t("company.interviewTimeLabel")}</Label>
                      <Input
                        type="datetime-local"
                        value={statusForm.interviewScheduledAt}
                        onChange={(e) =>
                          setStatusForm({ ...statusForm, interviewScheduledAt: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t("company.interviewLinkLabel")}</Label>
                    <Input
                      type="url"
                      value={statusForm.interviewLink}
                      onChange={(e) =>
                        setStatusForm({ ...statusForm, interviewLink: e.target.value })
                      }
                      placeholder="https://meet.google.com/..."
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>{t("company.companyNotesLabel")}</Label>
                    <Textarea
                      rows={3}
                      value={statusForm.companyNotes}
                      onChange={(e) =>
                        setStatusForm({ ...statusForm, companyNotes: e.target.value })
                      }
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setSelectedApp(null)}>
                      {t("actions.cancel")}
                    </Button>
                    <Button
                      type="submit"
                      variant="teal"
                      disabled={
                        updateApplicationStatus.isPending ||
                        company.verification_status !== "verified"
                      }
                    >
                      {updateApplicationStatus.isPending && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                      {t("company.saveDecisionButton")}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
