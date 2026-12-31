import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Bookmark,
  Briefcase,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Flag,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Video,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useCareerPaths } from "@/hooks/useRoadmap";
import {
  useCareerMutations,
  useMyApplications,
  useMyInterviews,
  useMyInvitations,
  useSavedJobIds,
  useVerifiedJobs,
} from "@/hooks/useCareer";
import { useMyPortfolio } from "@/hooks/usePortfolio";
import { useLanguage } from "@/hooks/useLanguage";
import { parseJsonStringList } from "@/services/company.service";
import { platformCmsService } from "@/services/platform-cms.service";
import { chatService } from "@/services/chat.service";
import { resumeService } from "@/services/resume.service";
import type { VerifiedJobWithCompany } from "@/services/career.service";
import { formatCurrency } from "@/lib/utils";

export default function CareerCenterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isId = language === "id";
  const { userId } = useAuth();
  const [openingChatId, setOpeningChatId] = useState<string | null>(null);
  const { data: paths, isLoading: pathsLoading } = useCareerPaths();
  const { data: jobs = [], isLoading: jobsLoading } = useVerifiedJobs();
  const { data: savedJobIds = [] } = useSavedJobIds(userId ?? undefined);
  const { data: myApplications = [], isLoading: appsLoading } = useMyApplications(
    userId ?? undefined,
  );
  const { data: myInterviews = [] } = useMyInterviews(userId ?? undefined);
  const { data: myInvitations = [], isLoading: invsLoading } = useMyInvitations(
    userId ?? undefined,
  );
  const { data: articles = [] } = useQuery({
    queryKey: ["career-articles-published"],
    queryFn: () => platformCmsService.listCareerArticles(true),
  });
  const { data: myPortfolio } = useMyPortfolio(userId ?? undefined);
  const { data: myResumeData } = useQuery({
    queryKey: ["my-resume-builder", userId],
    queryFn: () => resumeService.getMyResumeBuilderData(userId!, null),
    enabled: Boolean(userId),
  });
  const { applyToJob, withdrawApplication, respondToInvitation, reportJobOrCompany, toggleSaveJob } =
    useCareerMutations(userId ?? undefined);

  const [tab, setTab] = useState<"jobs" | "applications" | "invitations" | "guides">("jobs");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [onlySaved, setOnlySaved] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Detail modal
  const [detailJob, setDetailJob] = useState<VerifiedJobWithCompany | null>(null);

  // Apply modal
  const [applyingJob, setApplyingJob] = useState<VerifiedJobWithCompany | null>(null);
  const [applyForm, setApplyForm] = useState({ coverNote: "", resumeUrl: "" });

  // Report modal
  const [reportingJob, setReportingJob] = useState<VerifiedJobWithCompany | null>(null);
  const [reportForm, setReportForm] = useState({ reason: "", details: "" });

  const cvPoints = t("careerCenter.cvPoints", { returnObjects: true }) as string[];
  const interviewPoints = t("careerCenter.interviewPoints", { returnObjects: true }) as string[];
  const locale = language === "id" ? "id-ID" : "en-US";

  const appliedJobIds = useMemo(
    () => new Set(myApplications.filter((a) => a.status !== "withdrawn").map((a) => a.job_id)),
    [myApplications],
  );

  const categories = useMemo(
    () => Array.from(new Set(jobs.map((j) => j.category).filter(Boolean))),
    [jobs],
  );

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const loc = locationFilter.trim().toLowerCase();
    return jobs.filter((job) => {
      if (typeFilter !== "all" && job.employment_type !== typeFilter) return false;
      if (modeFilter !== "all" && job.work_mode !== modeFilter) return false;
      if (categoryFilter !== "all" && job.category !== categoryFilter) return false;
      if (onlySaved && !savedJobIds.includes(job.id)) return false;
      if (loc && !job.location.toLowerCase().includes(loc)) return false;
      if (!q) return true;
      const skills = parseJsonStringList(job.skills).join(" ").toLowerCase();
      return (
        job.title.toLowerCase().includes(q) ||
        job.company.name.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        skills.includes(q)
      );
    });
  }, [jobs, search, locationFilter, categoryFilter, typeFilter, modeFilter, onlySaved, savedJobIds]);

  const pendingInvitationsCount = myInvitations.filter((i) => i.status === "pending").length;

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    setBanner(null);
    try {
      await applyToJob.mutateAsync({
        jobId: applyingJob.id,
        coverNote: applyForm.coverNote,
        resumeUrl: applyForm.resumeUrl || null,
      });
      setApplyingJob(null);
      setApplyForm({ coverNote: "", resumeUrl: "" });
      setBanner({ type: "success", text: t("careerCenter.applySuccess") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingJob || reportForm.reason.trim().length < 3) return;
    setBanner(null);
    try {
      await reportJobOrCompany.mutateAsync({
        companyId: reportingJob.company_id,
        jobId: reportingJob.id,
        reason: reportForm.reason,
        details: reportForm.details,
      });
      setReportingJob(null);
      setReportForm({ reason: "", details: "" });
      setBanner({ type: "success", text: t("careerCenter.reportSuccess") });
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
        eyebrow={t("careerCenter.eyebrow")}
        title={t("careerCenter.title")}
        description={t("careerCenter.subtitle")}
        actions={
          <Button variant="navy" size="sm" asChild>
            <Link to="/dashboard/portfolio">{t("nav.portfolio")}</Link>
          </Button>
        }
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

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={tab === "jobs" ? "navy" : "outline"}
            onClick={() => setTab("jobs")}
          >
            <Briefcase className="h-4 w-4" />
            {t("careerCenter.tabJobs")} ({jobs.length})
          </Button>
          <Button
            size="sm"
            variant={tab === "applications" ? "navy" : "outline"}
            onClick={() => setTab("applications")}
          >
            <Send className="h-4 w-4" />
            {t("careerCenter.tabMyApplications")} ({myApplications.length})
          </Button>
          <Button
            size="sm"
            variant={tab === "invitations" ? "navy" : "outline"}
            onClick={() => setTab("invitations")}
          >
            <Mail className="h-4 w-4" />
            {t("careerCenter.tabInvitations")}
            {pendingInvitationsCount > 0 ? ` (${pendingInvitationsCount})` : ""}
          </Button>
          <Button
            size="sm"
            variant={tab === "guides" ? "navy" : "outline"}
            onClick={() => setTab("guides")}
          >
            <FileText className="h-4 w-4" />
            {t("careerCenter.tabGuides")}
          </Button>
        </div>

        {/* TAB 1: VERIFIED JOBS */}
        {tab === "jobs" && (
          <div className="space-y-5">
            <div className="grid gap-3 md:grid-cols-6">
              <div className="relative md:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t("careerCenter.searchJobsPlaceholder")}
                  className="pl-9"
                />
              </div>
              <Input
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                placeholder={isId ? "Filter lokasi..." : "Filter location..."}
              />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-10 rounded-lg border border-input bg-white px-3 text-sm"
              >
                <option value="all">{isId ? "Semua Kategori" : "All Categories"}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-10 rounded-lg border border-input bg-white px-3 text-sm"
              >
                <option value="all">{t("careerCenter.allEmploymentTypes")}</option>
                {(["full_time", "part_time", "internship", "freelance", "contract"] as const).map(
                  (et) => (
                    <option key={et} value={et}>
                      {t(`careerCenter.employmentType.${et}`)}
                    </option>
                  ),
                )}
              </select>
              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value)}
                className="h-10 rounded-lg border border-input bg-white px-3 text-sm"
              >
                <option value="all">{t("careerCenter.allWorkModes")}</option>
                {(["remote", "hybrid", "onsite"] as const).map((wm) => (
                  <option key={wm} value={wm}>
                    {t(`careerCenter.workMode.${wm}`)}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant={onlySaved ? "teal" : "outline"}
                onClick={() => setOnlySaved((v) => !v)}
              >
                <Bookmark className={`h-3.5 w-3.5 ${onlySaved ? "fill-current" : ""}`} />
                {isId ? "Lowongan Tersimpan" : "Saved Jobs"} ({savedJobIds.length})
              </Button>
            </div>

            {jobsLoading ? (
              <LoadingSpinner />
            ) : filteredJobs.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-12 text-center">
                  <Briefcase className="mx-auto h-10 w-10 text-brand-muted" />
                  <p className="mt-3 text-sm font-semibold text-brand-ink">
                    {t("careerCenter.emptyJobsTitle")}
                  </p>
                  <p className="mt-1 text-xs text-brand-muted">
                    {t("careerCenter.emptyJobsDesc")}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredJobs.map((job) => {
                  const skills = parseJsonStringList(job.skills);
                  const alreadyApplied = appliedJobIds.has(job.id);
                  const isSaved = savedJobIds.includes(job.id);
                  return (
                    <Card key={job.id} className="flex flex-col justify-between">
                      <CardContent className="space-y-3 p-5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-teal">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                {job.company.name}
                              </span>
                              <Badge variant="outline">
                                {t(`careerCenter.employmentType.${job.employment_type}`)}
                              </Badge>
                            </div>
                            <h3 className="mt-1.5 text-base font-bold text-brand-navy">
                              {job.title}
                            </h3>
                          </div>
                          <div className="flex items-center gap-1">
                            {job.beginner_friendly && (
                              <Badge variant="purple">Level {job.recommended_min_level}+</Badge>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Save job"
                              onClick={() =>
                                void toggleSaveJob.mutateAsync({
                                  jobId: job.id,
                                  currentlySaved: isSaved,
                                })
                              }
                            >
                              <Bookmark
                                className={`h-4 w-4 ${isSaved ? "fill-brand-teal text-brand-teal" : "text-brand-muted"}`}
                              />
                            </Button>
                          </div>
                        </div>

                        <p className="flex flex-wrap items-center gap-2 text-xs text-brand-muted">
                          <span>{t(`careerCenter.workMode.${job.work_mode}`)}</span>
                          {job.location && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" />
                                {job.location}
                              </span>
                            </>
                          )}
                          {(job.salary_min != null || job.salary_max != null) && (
                            <>
                              <span>·</span>
                              <span className="font-semibold text-brand-ink">
                                {job.salary_min != null
                                  ? formatCurrency(job.salary_min, job.currency, locale)
                                  : "—"}
                                {job.salary_max != null
                                  ? ` – ${formatCurrency(job.salary_max, job.currency, locale)}`
                                  : ""}
                              </span>
                            </>
                          )}
                        </p>

                        <p className="line-clamp-3 text-xs leading-relaxed text-brand-ink">
                          {job.description}
                        </p>

                        {skills.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {skills.slice(0, 6).map((sk) => (
                              <Badge key={sk} variant="outline">
                                {sk}
                              </Badge>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs"
                              onClick={() => setDetailJob(job)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              {isId ? "Detail" : "Details"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-xs text-brand-muted hover:text-red-600"
                              onClick={() => {
                                setReportingJob(job);
                                setReportForm({ reason: "", details: "" });
                              }}
                            >
                              <Flag className="h-3.5 w-3.5" />
                              {t("careerCenter.reportJobButton")}
                            </Button>
                          </div>

                          <Button
                            variant={alreadyApplied ? "outline" : "teal"}
                            size="sm"
                            disabled={alreadyApplied}
                            onClick={() => {
                              setApplyingJob(job);
                              setApplyForm({ coverNote: "", resumeUrl: "" });
                            }}
                          >
                            <Send className="h-3.5 w-3.5" />
                            {alreadyApplied
                              ? t("careerCenter.alreadyApplied")
                              : t("careerCenter.applyButton")}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MY APPLICATIONS & INTERVIEWS */}
        {tab === "applications" && (
          <div className="space-y-5">
            {myInterviews.length > 0 && (
              <Card className="border-brand-purple/30 bg-brand-purple/5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Calendar className="h-4 w-4 text-brand-purple" />
                    {isId ? "Jadwal Wawancara Anda" : "Your Upcoming Interviews"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {myInterviews.map((iv) => (
                    <div
                      key={iv.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-white p-3.5 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-brand-navy">{iv.job_title}</span>
                          <Badge variant="outline">{iv.company_name}</Badge>
                          <Badge variant={iv.status === "cancelled" ? "destructive" : "purple"}>
                            {iv.status}
                          </Badge>
                        </div>
                        <p className="flex flex-wrap items-center gap-3 text-brand-muted">
                          <span>{new Date(iv.scheduled_at).toLocaleString()}</span>
                          <span className="inline-flex items-center gap-1">
                            {iv.interview_mode === "online" ? (
                              <Video className="h-3.5 w-3.5" />
                            ) : (
                              <MapPin className="h-3.5 w-3.5" />
                            )}
                            {iv.interview_mode}
                          </span>
                        </p>
                      </div>
                      {iv.meeting_link_or_location && (
                        iv.meeting_link_or_location.startsWith("http") ? (
                          <Button size="sm" variant="teal" asChild>
                            <a href={iv.meeting_link_or_location} target="_blank" rel="noreferrer">
                              <ExternalLink className="h-3.5 w-3.5" />
                              Join
                            </a>
                          </Button>
                        ) : (
                          <span className="font-medium text-brand-ink">
                            {iv.meeting_link_or_location}
                          </span>
                        )
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {appsLoading ? (
              <LoadingSpinner />
            ) : myApplications.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-brand-muted">
                  {t("careerCenter.noApplicationsYet")}
                </CardContent>
              </Card>
            ) : (
              myApplications.map((app) => (
                <Card key={app.id}>
                  <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-brand-navy">{app.job_title}</h3>
                        <Badge variant="outline">{app.company_name}</Badge>
                        <Badge
                          variant={
                            app.status === "offered"
                              ? "teal"
                              : app.status === "rejected" || app.status === "withdrawn"
                                ? "destructive"
                                : app.status === "interview" || app.status === "shortlisted"
                                  ? "purple"
                                  : "navy"
                          }
                        >
                          {t(`careerCenter.appStatus.${app.status}`)}
                        </Badge>
                      </div>
                      <p className="text-xs text-brand-muted">
                        {t(`careerCenter.employmentType.${app.job_employment_type}`)} ·{" "}
                        {t(`careerCenter.workMode.${app.job_work_mode}`)}
                        {app.job_location ? ` · ${app.job_location}` : ""}
                      </p>
                      {app.company_notes && (
                        <p className="text-xs text-brand-ink">
                          <strong>{t("company.companyNotesLabel")}:</strong> {app.company_notes}
                        </p>
                      )}
                      {app.interview_scheduled_at && (
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-purple">
                          <Calendar className="h-3.5 w-3.5" />
                          {t("careerCenter.interviewScheduleLabel")}:{" "}
                          {new Date(app.interview_scheduled_at).toLocaleString()}
                          {app.interview_link && app.interview_link.startsWith("http") && (
                            <a
                              href={app.interview_link}
                              target="_blank"
                              rel="noreferrer"
                              className="ml-2 inline-flex items-center gap-1 underline"
                            >
                              Join <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </p>
                      )}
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
                            navigate(`/dashboard/messages?thread=${encodeURIComponent(threadId)}`);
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
                        {t("chat.chatCompanyButton")}
                      </Button>

                      {["submitted", "reviewed", "shortlisted", "interview"].includes(app.status) && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={withdrawApplication.isPending}
                          onClick={() => void withdrawApplication.mutateAsync(app.id)}
                        >
                          {t("careerCenter.withdrawButton")}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 3: COMPANY INVITATIONS */}
        {tab === "invitations" && (
          <div className="space-y-4">
            {invsLoading ? (
              <LoadingSpinner />
            ) : myInvitations.length === 0 ? (
              <Card>
                <CardContent className="space-y-2 py-12 text-center">
                  <Mail className="mx-auto h-10 w-10 text-brand-muted" />
                  <p className="text-sm font-semibold text-brand-ink">
                    {t("careerCenter.noInvitationsYet")}
                  </p>
                  <p className="text-xs text-brand-muted">{t("careerCenter.openToWorkTip")}</p>
                </CardContent>
              </Card>
            ) : (
              myInvitations.map((inv) => (
                <Card key={inv.id}>
                  <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-brand-navy">{inv.company_name}</h3>
                        {inv.job_title && <Badge variant="navy">{inv.job_title}</Badge>}
                        <Badge
                          variant={
                            inv.status === "accepted"
                              ? "teal"
                              : inv.status === "declined"
                                ? "destructive"
                                : "warning"
                          }
                        >
                          {t(`careerCenter.invitationStatus.${inv.status}`)}
                        </Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-brand-ink">{inv.message}</p>
                      <p className="text-[11px] text-brand-muted">
                        {new Date(inv.created_at).toLocaleDateString()}
                      </p>
                    </div>

                    {inv.status === "pending" && (
                      <div className="flex shrink-0 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={respondToInvitation.isPending}
                          onClick={() =>
                            void respondToInvitation.mutateAsync({
                              invitationId: inv.id,
                              status: "declined",
                            })
                          }
                        >
                          {t("careerCenter.declineInvitation")}
                        </Button>
                        <Button
                          variant="teal"
                          size="sm"
                          disabled={respondToInvitation.isPending}
                          onClick={() =>
                            void respondToInvitation.mutateAsync({
                              invitationId: inv.id,
                              status: "accepted",
                            })
                          }
                        >
                          {t("careerCenter.acceptInvitation")}
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}

        {/* TAB 4: CAREER GUIDES, SKILL PATHS & PUBLISHED ARTICLES */}
        {tab === "guides" && (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <FileText className="h-4 w-4 text-brand-teal" />
                    {t("careerCenter.cvTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-sm text-brand-ink">
                    {cvPoints.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    {t("careerCenter.interviewTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2.5 text-sm text-brand-ink">
                    {interviewPoints.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>

            {articles.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {isId ? "Artikel & Informasi Karier" : "Career Articles & Guides"}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 md:grid-cols-2">
                  {articles.map((art) => (
                    <div
                      key={art.id}
                      className="space-y-2 rounded-xl border border-border bg-brand-surface p-4"
                    >
                      <Badge variant="outline">{art.category}</Badge>
                      <h3 className="text-sm font-bold text-brand-navy">{art.title}</h3>
                      {art.excerpt && <p className="text-xs text-brand-muted">{art.excerpt}</p>}
                      <p className="whitespace-pre-line text-xs leading-relaxed text-brand-ink">
                        {art.content}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Briefcase className="h-4 w-4 text-brand-navy" />
                  {t("careerCenter.recommendedTracksTitle")}
                </CardTitle>
                <CardDescription>{t("careerCenter.subtitle")}</CardDescription>
              </CardHeader>
              <CardContent>
                {pathsLoading ? (
                  <LoadingSpinner />
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {(paths ?? []).map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-border bg-brand-surface p-4"
                      >
                        <h3 className="text-sm font-bold text-brand-navy">
                          {language === "id" ? p.title_id : p.title_en}
                        </h3>
                        <p className="mt-1 text-xs text-brand-muted">
                          {language === "id" ? p.description_id : p.description_en}
                        </p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {p.skill_requirements.map((s) => (
                            <Badge key={s} variant="outline">
                              {s}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Job Detail Modal */}
      <Dialog open={Boolean(detailJob)} onOpenChange={(o) => !o && setDetailJob(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogTitle>{detailJob?.title}</DialogTitle>
          <DialogDescription>
            {detailJob?.company.name} · {detailJob?.location}
          </DialogDescription>
          {detailJob && (
            <div className="mt-3 space-y-4 text-xs">
              <div className="flex flex-wrap gap-2">
                <Badge variant="navy">
                  {t(`careerCenter.employmentType.${detailJob.employment_type}`)}
                </Badge>
                <Badge variant="outline">
                  {t(`careerCenter.workMode.${detailJob.work_mode}`)}
                </Badge>
                {detailJob.min_education && (
                  <Badge variant="outline">Pendidikan: {detailJob.min_education}</Badge>
                )}
                {detailJob.experience_required && (
                  <Badge variant="outline">Pengalaman: {detailJob.experience_required}</Badge>
                )}
                {detailJob.application_deadline && (
                  <Badge variant="warning">Batas: {detailJob.application_deadline}</Badge>
                )}
              </div>

              <p className="whitespace-pre-line leading-relaxed text-brand-ink">
                {detailJob.description}
              </p>

              {parseJsonStringList(detailJob.responsibilities).length > 0 && (
                <div>
                  <p className="font-bold text-brand-navy">Tanggung Jawab</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-brand-ink">
                    {parseJsonStringList(detailJob.responsibilities).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {parseJsonStringList(detailJob.requirements).length > 0 && (
                <div>
                  <p className="font-bold text-brand-navy">Kualifikasi</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-brand-ink">
                    {parseJsonStringList(detailJob.requirements).map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" onClick={() => setDetailJob(null)}>
                  {t("actions.close")}
                </Button>
                <Button
                  variant="teal"
                  disabled={appliedJobIds.has(detailJob.id)}
                  onClick={() => {
                    const target = detailJob;
                    setDetailJob(null);
                    setApplyingJob(target);
                  }}
                >
                  <Send className="h-3.5 w-3.5" />
                  {appliedJobIds.has(detailJob.id)
                    ? t("careerCenter.alreadyApplied")
                    : t("careerCenter.applyButton")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 1-Click Apply Dialog */}
      <Dialog open={Boolean(applyingJob)} onOpenChange={(o) => !o && setApplyingJob(null)}>
        <DialogContent>
          <DialogTitle>{applyingJob?.title}</DialogTitle>
          <DialogDescription>{applyingJob?.company.name}</DialogDescription>

          <form onSubmit={handleApply} className="mt-4 space-y-4">
            <div className="rounded-xl border border-border bg-brand-surface p-3 text-xs">
              {myPortfolio?.portfolio?.is_public && myPortfolio.portfolio.public_slug ? (
                <p className="text-teal-800">
                  {t("careerCenter.portfolioAttachedNotice", {
                    slug: `/portfolio/${myPortfolio.portfolio.public_slug}`,
                  })}
                </p>
              ) : (
                <p className="text-amber-800">{t("careerCenter.portfolioNotPublicNotice")}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>{t("careerCenter.coverNoteLabel")}</Label>
              <Textarea
                rows={4}
                value={applyForm.coverNote}
                onChange={(e) => setApplyForm({ ...applyForm, coverNote: e.target.value })}
                placeholder={t("careerCenter.coverNotePlaceholder")}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>{t("careerCenter.resumeUrlLabel")}</Label>
                {myResumeData?.saved?.share_token && myResumeData.saved.is_shareable ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-[11px]"
                    onClick={() =>
                      setApplyForm((p) => ({
                        ...p,
                        resumeUrl: resumeService.buildShareUrl(myResumeData.saved!.share_token),
                      }))
                    }
                  >
                    <FileText className="h-3 w-3 text-brand-teal" />
                    {t("cvBuilder.attachMyAtsCvButton")}
                  </Button>
                ) : (
                  <Link
                    to="/dashboard/cv-builder"
                    className="text-[11px] font-semibold text-brand-teal hover:underline"
                  >
                    {t("cvBuilder.createAtsCvLink")}
                  </Link>
                )}
              </div>
              <Input
                type="url"
                value={applyForm.resumeUrl}
                onChange={(e) => setApplyForm({ ...applyForm, resumeUrl: e.target.value })}
                placeholder="https://drive.google.com/..."
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setApplyingJob(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={applyToJob.isPending}>
                {applyToJob.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {t("careerCenter.submitApplicationButton")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Suspicious Job Dialog */}
      <Dialog open={Boolean(reportingJob)} onOpenChange={(o) => !o && setReportingJob(null)}>
        <DialogContent>
          <DialogTitle>{t("careerCenter.reportModalTitle")}</DialogTitle>
          <DialogDescription>
            {reportingJob?.title} — {reportingJob?.company.name}
          </DialogDescription>

          <form onSubmit={handleReport} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label>{t("careerCenter.reportReasonLabel")} *</Label>
              <Input
                required
                minLength={3}
                value={reportForm.reason}
                onChange={(e) => setReportForm({ ...reportForm, reason: e.target.value })}
                placeholder={t("careerCenter.reportReasonPlaceholder")}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("careerCenter.reportDetailsLabel")}</Label>
              <Textarea
                rows={3}
                value={reportForm.details}
                onChange={(e) => setReportForm({ ...reportForm, details: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReportingJob(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="navy" disabled={reportJobOrCompany.isPending}>
                {reportJobOrCompany.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("careerCenter.submitReportButton")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
