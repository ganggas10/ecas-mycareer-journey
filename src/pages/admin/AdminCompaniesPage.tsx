import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Flag,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useAdminCompanies,
  useAdminCompanyReports,
  useAdminMutations,
} from "@/hooks/useAdmin";
import type { AdminCompanyItem, AdminCompanyReportItem } from "@/services/admin.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export default function AdminCompaniesPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const {
    data: companies = [],
    isLoading: compLoading,
    error: compErr,
    refetch: refetchCompanies,
  } = useAdminCompanies();
  const {
    data: reports = [],
    isLoading: repLoading,
    error: repErr,
    refetch: refetchReports,
  } = useAdminCompanyReports();
  const { verifyCompany, resolveCompanyReport } = useAdminMutations(userId ?? undefined);

  const [tab, setTab] = useState<"companies" | "reports">("companies");
  const [statusFilter, setStatusFilter] = useState("all");
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [selectedCompany, setSelectedCompany] = useState<AdminCompanyItem | null>(null);
  const [verifyForm, setVerifyForm] = useState({
    status: "verified" as "pending" | "verified" | "rejected" | "needs_revision" | "suspended",
    notes: "",
    isActive: true,
  });

  const [selectedReport, setSelectedReport] = useState<AdminCompanyReportItem | null>(null);
  const [reportForm, setReportForm] = useState({
    status: "resolved" as "open" | "reviewing" | "resolved" | "dismissed",
    adminNotes: "",
  });

  const filteredCompanies = useMemo(() => {
    if (statusFilter === "all") return companies;
    return companies.filter((c) => c.verification_status === statusFilter);
  }, [companies, statusFilter]);

  if (compLoading || repLoading) return <LoadingSpinner />;
  if (compErr || repErr) {
    return (
      <ErrorState
        message={t("status.errorGeneric")}
        onRetry={() => {
          void refetchCompanies();
          void refetchReports();
        }}
      />
    );
  }

  const openVerify = (c: AdminCompanyItem) => {
    setSelectedCompany(c);
    setVerifyForm({
      status: c.verification_status === "pending" ? "verified" : c.verification_status,
      notes: c.verification_notes ?? "",
      isActive: c.is_active ?? true,
    });
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompany) return;
    setBanner(null);
    try {
      await verifyCompany.mutateAsync({
        companyId: selectedCompany.id,
        status: verifyForm.status,
        notes: verifyForm.notes || null,
        isActive: verifyForm.isActive,
      });
      setSelectedCompany(null);
      setBanner({ type: "success", text: t("admin.companyStatusUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const openReport = (r: AdminCompanyReportItem) => {
    setSelectedReport(r);
    setReportForm({
      status: r.status === "open" ? "resolved" : r.status,
      adminNotes: r.admin_notes ?? "",
    });
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReport) return;
    setBanner(null);
    try {
      await resolveCompanyReport.mutateAsync({
        reportId: selectedReport.id,
        status: reportForm.status,
        adminNotes: reportForm.adminNotes || null,
      });
      setSelectedReport(null);
      setBanner({ type: "success", text: t("admin.reportUpdated") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  const openReportsCount = reports.filter((r) => r.status === "open" || r.status === "reviewing").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("admin.eyebrow")}
        title={t("admin.companiesTitle")}
        description={t("admin.companiesSubtitle")}
      />

      <div className="container space-y-5 pb-8">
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

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={tab === "companies" ? "navy" : "outline"}
            size="sm"
            onClick={() => setTab("companies")}
          >
            <Building2 className="h-4 w-4" />
            {t("admin.tabCompanies")} ({companies.length})
          </Button>
          <Button
            variant={tab === "reports" ? "navy" : "outline"}
            size="sm"
            onClick={() => setTab("reports")}
          >
            <Flag className="h-4 w-4" />
            {t("admin.tabSafetyReports")} ({openReportsCount})
          </Button>
        </div>

        {tab === "companies" ? (
          <>
            <div className="flex flex-wrap gap-2">
              {(["all", "pending", "verified", "needs_revision", "rejected", "suspended"] as const).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={statusFilter === st ? "teal" : "outline"}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === "all"
                    ? t("company.allStatusesFilter")
                    : t(`company.verificationStatus.${st}`)}
                </Button>
              ))}
            </div>

            {filteredCompanies.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-brand-muted">
                  {t("admin.noCompaniesFound")}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filteredCompanies.map((comp) => (
                  <Card key={comp.id}>
                    <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-brand-navy">{comp.name}</h3>
                          <Badge
                            variant={
                              comp.verification_status === "verified"
                                ? "teal"
                                : comp.verification_status === "pending"
                                  ? "warning"
                                  : "destructive"
                            }
                          >
                            {t(`company.verificationStatus.${comp.verification_status}`)}
                          </Badge>
                          <Badge variant="outline">{t(`company.industries.${comp.industry}`)}</Badge>
                          <Badge variant="outline">
                            {comp.jobs_count} {t("nav.companyJobs")}
                          </Badge>
                        </div>
                        <p className="text-xs text-brand-muted">
                          {comp.owner_name} · {comp.contact_email || "—"} · {comp.location || "—"}
                        </p>
                        {comp.description && (
                          <p className="line-clamp-2 text-xs text-brand-ink">{comp.description}</p>
                        )}
                        <div className="flex flex-wrap gap-3 pt-1 text-xs">
                          {comp.website_url && (
                            <a
                              href={comp.website_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                            >
                              Website <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                          {comp.verification_document_url && (
                            <a
                              href={comp.verification_document_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-brand-teal hover:underline"
                            >
                              {t("company.fields.verificationDoc")}{" "}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>

                      <Button variant="outline" size="sm" onClick={() => openVerify(comp)}>
                        <ShieldCheck className="h-4 w-4" />
                        {t("admin.verifyCompanyAction")}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="space-y-4">
            {reports.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-sm text-brand-muted">
                  {t("admin.noReportsFound")}
                </CardContent>
              </Card>
            ) : (
              reports.map((rep) => (
                <Card key={rep.id}>
                  <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-brand-ink">{rep.reason}</p>
                        <Badge
                          variant={
                            rep.status === "resolved"
                              ? "teal"
                              : rep.status === "dismissed"
                                ? "outline"
                                : "warning"
                          }
                        >
                          {rep.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-brand-muted">
                        {rep.reporter_name}
                        {rep.company_name ? ` → ${rep.company_name}` : ""}
                        {rep.job_title ? ` (${rep.job_title})` : ""}
                      </p>
                      {rep.details && <p className="text-xs text-brand-ink">{rep.details}</p>}
                    </div>
                    <Button variant="outline" size="sm" onClick={() => openReport(rep)}>
                      {t("admin.reviewReportAction")}
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      {/* Verify Company Modal */}
      <Dialog open={Boolean(selectedCompany)} onOpenChange={(o) => !o && setSelectedCompany(null)}>
        <DialogContent>
          <DialogTitle>{selectedCompany?.name}</DialogTitle>
          <DialogDescription>{t("admin.verifyCompanyModalDesc")}</DialogDescription>

          <form onSubmit={handleVerifySubmit} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.verificationDecisionLabel")}</Label>
              <select
                value={verifyForm.status}
                onChange={(e) =>
                  setVerifyForm({
                    ...verifyForm,
                    status: e.target.value as typeof verifyForm.status,
                  })
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="verified">{t("company.verificationStatus.verified")}</option>
                <option value="pending">{t("company.verificationStatus.pending")}</option>
                <option value="needs_revision">{t("company.verificationStatus.needs_revision")}</option>
                <option value="rejected">{t("company.verificationStatus.rejected")}</option>
                <option value="suspended">{t("company.verificationStatus.suspended")}</option>
              </select>
            </div>

            <label className="flex items-center gap-2 text-sm text-brand-ink">
              <input
                type="checkbox"
                checked={verifyForm.isActive}
                onChange={(e) => setVerifyForm({ ...verifyForm, isActive: e.target.checked })}
                className="h-4 w-4 rounded border-input"
              />
              <span>{t("admin.companyActiveToggle")}</span>
            </label>

            <div className="space-y-1.5">
              <Label>{t("company.adminNotesLabel")}</Label>
              <Textarea
                rows={3}
                value={verifyForm.notes}
                onChange={(e) => setVerifyForm({ ...verifyForm, notes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSelectedCompany(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="teal" disabled={verifyCompany.isPending}>
                {verifyCompany.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Resolution Modal */}
      <Dialog open={Boolean(selectedReport)} onOpenChange={(o) => !o && setSelectedReport(null)}>
        <DialogContent>
          <DialogTitle>{selectedReport?.reason}</DialogTitle>
          <DialogDescription>{selectedReport?.company_name ?? ""}</DialogDescription>

          <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <Label>{t("admin.reportStatusLabel")}</Label>
              <select
                value={reportForm.status}
                onChange={(e) =>
                  setReportForm({
                    ...reportForm,
                    status: e.target.value as typeof reportForm.status,
                  })
                }
                className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="reviewing">reviewing</option>
                <option value="resolved">resolved</option>
                <option value="dismissed">dismissed</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label>{t("company.adminNotesLabel")}</Label>
              <Textarea
                rows={3}
                value={reportForm.adminNotes}
                onChange={(e) => setReportForm({ ...reportForm, adminNotes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setSelectedReport(null)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="navy" disabled={resolveCompanyReport.isPending}>
                {resolveCompanyReport.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
