import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Calendar, CheckCircle2, ExternalLink, Loader2, MapPin, Plus, Video } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useCompanyApplications,
  useCompanyInterviews,
  useCompanyMutations,
  useMyCompany,
} from "@/hooks/useCompany";
import type { CompanyInterviewItem } from "@/services/company.service";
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

export default function CompanyInterviewsPage() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { userId } = useAuth();
  const { data: company, isLoading: compLoading } = useMyCompany(userId ?? undefined);
  const {
    data: interviews = [],
    isLoading: intLoading,
    error,
    refetch,
  } = useCompanyInterviews(company?.id);
  const { data: applications = [] } = useCompanyApplications(company?.id);
  const { scheduleInterview } = useCompanyMutations(userId ?? undefined, company?.id);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CompanyInterviewItem | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [form, setForm] = useState({
    applicationId: "",
    scheduledAt: "",
    interviewMode: "online" as "online" | "offline",
    meetingLinkOrLocation: "",
    notes: "",
    status: "scheduled" as "scheduled" | "rescheduled" | "completed" | "cancelled",
  });

  if (compLoading || intLoading) return <LoadingSpinner />;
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

  const eligibleApps = applications.filter((a) => a.status !== "withdrawn" && a.status !== "rejected");
  const isVerified = company.verification_status === "verified";

  const openCreate = () => {
    setEditing(null);
    setForm({
      applicationId: eligibleApps[0]?.id ?? "",
      scheduledAt: "",
      interviewMode: "online",
      meetingLinkOrLocation: "",
      notes: "",
      status: "scheduled",
    });
    setDialogOpen(true);
  };

  const openEdit = (item: CompanyInterviewItem) => {
    setEditing(item);
    setForm({
      applicationId: item.application_id,
      scheduledAt: item.scheduled_at.slice(0, 16),
      interviewMode: item.interview_mode,
      meetingLinkOrLocation: item.meeting_link_or_location,
      notes: item.notes ?? "",
      status: item.status === "scheduled" ? "rescheduled" : item.status,
    });
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.applicationId || !form.scheduledAt) return;
    setBanner(null);
    try {
      await scheduleInterview.mutateAsync({
        applicationId: form.applicationId,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        interviewMode: form.interviewMode,
        meetingLinkOrLocation: form.meetingLinkOrLocation,
        notes: form.notes || null,
        interviewId: editing?.id ?? null,
        status: form.status,
      });
      setDialogOpen(false);
      setBanner({
        type: "success",
        text: isId
          ? "Jadwal wawancara tersimpan dan undangan notifikasi telah dikirim ke kandidat."
          : "Interview saved and notification sent to the candidate.",
      });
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
        title={t("company.interviewsTitle")}
        description={t("company.interviewsSubtitle")}
        actions={
          <Button
            variant="teal"
            size="sm"
            disabled={!isVerified || eligibleApps.length === 0}
            onClick={openCreate}
          >
            <Plus className="h-4 w-4" />
            {t("company.scheduleInterviewButton")}
          </Button>
        }
      />

      <div className="container space-y-5 py-8">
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

        {interviews.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="mx-auto h-10 w-10 text-brand-muted" />
              <p className="mt-3 text-sm font-semibold text-brand-ink">
                {t("company.noInterviewsYet")}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {interviews.map((item) => (
              <Card key={item.id}>
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-brand-navy">{item.candidate_name}</p>
                      <Badge variant="outline">{item.job_title}</Badge>
                      <Badge
                        variant={
                          item.status === "completed"
                            ? "teal"
                            : item.status === "cancelled"
                              ? "destructive"
                              : "purple"
                        }
                      >
                        {item.status}
                      </Badge>
                    </div>
                    <p className="flex flex-wrap items-center gap-3 text-xs text-brand-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(item.scheduled_at).toLocaleString()}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {item.interview_mode === "online" ? (
                          <Video className="h-3.5 w-3.5" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5" />
                        )}
                        {item.interview_mode}
                      </span>
                    </p>
                    {item.meeting_link_or_location && (
                      <p className="text-xs text-brand-ink">
                        {item.meeting_link_or_location.startsWith("http") ? (
                          <a
                            href={item.meeting_link_or_location}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-brand-teal hover:underline"
                          >
                            {item.meeting_link_or_location}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          item.meeting_link_or_location
                        )}
                      </p>
                    )}
                    {item.notes && <p className="text-xs text-brand-muted">{item.notes}</p>}
                  </div>

                  <Button variant="outline" size="sm" onClick={() => openEdit(item)}>
                    {isId ? "Ubah / Kelola" : "Manage"}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Create / Reschedule / Cancel Interview Modal */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogTitle>
            {editing ? (isId ? "Kelola Jadwal Wawancara" : "Manage Interview") : t("company.scheduleInterviewButton")}
          </DialogTitle>
          <DialogDescription>
            {isId
              ? "Perubahan jadwal otomatis mengirimkan notifikasi ke kandidat."
              : "Schedule changes automatically notify the candidate."}
          </DialogDescription>

          <form onSubmit={handleSave} className="mt-4 space-y-3">
            {!editing && (
              <div className="space-y-1">
                <Label>{isId ? "Pilih Kandidat Pelamar" : "Select Applicant"} *</Label>
                <select
                  required
                  value={form.applicationId}
                  onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {eligibleApps.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.applicant_name} — {a.job_title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{isId ? "Tanggal & Jam" : "Date & Time"} *</Label>
                <Input
                  type="datetime-local"
                  required
                  value={form.scheduledAt}
                  onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <Label>{isId ? "Metode" : "Mode"}</Label>
                <select
                  value={form.interviewMode}
                  onChange={(e) =>
                    setForm({ ...form, interviewMode: e.target.value as "online" | "offline" })
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <Label>
                {form.interviewMode === "online"
                  ? isId
                    ? "Tautan Meeting (Zoom / Google Meet)"
                    : "Meeting Link"
                  : isId
                    ? "Alamat Lokasi Wawancara"
                    : "Office Location"}
              </Label>
              <Input
                required
                value={form.meetingLinkOrLocation}
                onChange={(e) => setForm({ ...form, meetingLinkOrLocation: e.target.value })}
                placeholder={
                  form.interviewMode === "online"
                    ? "https://meet.google.com/..."
                    : "Jl. Sudirman No. 10, Ruang Meeting 2"
                }
              />
            </div>

            {editing && (
              <div className="space-y-1">
                <Label>Status</Label>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as typeof form.status })
                  }
                  className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="scheduled">scheduled</option>
                  <option value="rescheduled">rescheduled</option>
                  <option value="completed">completed</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </div>
            )}

            <div className="space-y-1">
              <Label>{t("company.companyNotesLabel")}</Label>
              <Textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={scheduleInterview.isPending}>
                {scheduleInterview.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
