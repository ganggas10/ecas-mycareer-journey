import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Award,
  Ban,
  ExternalLink,
  Eye,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DigitalCertificateModal,
  type DigitalCertificateData,
} from "@/components/certificates/DigitalCertificateModal";
import {
  certificateService,
  type AdminCertificateRow,
} from "@/services/certificate.service";

export function AdminCertificatesManager() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const qc = useQueryClient();

  const [query, setQuery] = useState("");
  const [previewCert, setPreviewCert] = useState<DigitalCertificateData | null>(null);
  const [revokeTarget, setRevokeTarget] = useState<AdminCertificateRow | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: certs = [], isLoading } = useQuery({
    queryKey: ["admin-all-certificates"],
    queryFn: () => certificateService.adminListCertificates(),
  });

  const manageMut = useMutation({
    mutationFn: (vars: {
      action: "revoke" | "restore";
      certificateId: string;
      reason?: string;
    }) => certificateService.adminManageCertificate(vars),
    onSuccess: () => {
      setRevokeTarget(null);
      setRevokeReason("");
      setFeedback(t("certificates.adminUpdated"));
      void qc.invalidateQueries({ queryKey: ["admin-all-certificates"] });
    },
  });

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return certs;
    return certs.filter(
      (c) =>
        c.holder_name.toLowerCase().includes(q) ||
        c.certificate_number.toLowerCase().includes(q) ||
        c.verification_code.toLowerCase().includes(q) ||
        c.course_title_id.toLowerCase().includes(q) ||
        c.course_title_en.toLowerCase().includes(q),
    );
  }, [certs, query]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-brand-teal" />
          <CardTitle>{t("certificates.adminRegistryTitle")} ({certs.length})</CardTitle>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("certificates.adminSearchPlaceholder")}
            className="pl-9"
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {feedback && (
          <div className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs text-teal-800">
            {feedback}
          </div>
        )}

        {revokeTarget && (
          <div className="space-y-2 rounded-xl border border-red-200 bg-red-50/70 p-4 text-xs">
            <p className="font-bold text-red-900">
              {t("certificates.revokeConfirmLabel", { number: revokeTarget.certificate_number })}
            </p>
            <Input
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              placeholder={t("certificates.revokeReasonPlaceholder")}
            />
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={manageMut.isPending}
                onClick={() =>
                  void manageMut.mutateAsync({
                    action: "revoke",
                    certificateId: revokeTarget.id,
                    reason: revokeReason,
                  })
                }
              >
                {t("certificates.confirmRevokeButton")}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setRevokeTarget(null);
                  setRevokeReason("");
                }}
              >
                {t("actions.cancel")}
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <p className="text-sm text-brand-muted">{t("status.loading")}</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-brand-muted">{t("certificates.adminEmpty")}</p>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-brand-surface/50 p-4 text-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Award className="h-4 w-4 text-brand-teal" />
                    <span className="text-sm font-bold text-brand-ink">{cert.holder_name}</span>
                    <Badge variant={cert.status === "revoked" ? "destructive" : "teal"}>
                      {cert.status === "revoked"
                        ? t("certificates.statusRevoked")
                        : t("certificates.statusVerified")}
                    </Badge>
                    {cert.score_percentage !== null && cert.score_percentage !== undefined && (
                      <Badge variant="navy">
                        {t("certificates.scoreShort", {
                          score: Math.round(Number(cert.score_percentage)),
                        })}
                      </Badge>
                    )}
                  </div>
                  <p className="font-medium text-brand-navy">
                    {isId ? cert.course_title_id : cert.course_title_en}
                  </p>
                  <p className="font-mono text-[11px] text-brand-muted">
                    {cert.certificate_number} · {cert.verification_code} ·{" "}
                    {new Date(cert.issued_at).toLocaleDateString()}
                  </p>
                  {cert.revoked_reason && (
                    <p className="text-[11px] text-red-600">{cert.revoked_reason}</p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setPreviewCert({
                        certificate_number: cert.certificate_number,
                        verification_code: cert.verification_code,
                        issued_at: cert.issued_at,
                        holder_name: cert.holder_name,
                        course_title_id: cert.course_title_id,
                        course_title_en: cert.course_title_en,
                        issued_by: cert.issued_by,
                        status: cert.status,
                        source_type: cert.source_type,
                        score_percentage: cert.score_percentage,
                      })
                    }
                  >
                    <Eye className="h-3.5 w-3.5" />
                    QR
                  </Button>
                  <Button type="button" size="sm" variant="outline" asChild>
                    <Link
                      to={`/verify/${encodeURIComponent(cert.verification_code)}`}
                      target="_blank"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                  {cert.status === "active" ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setRevokeTarget(cert)}
                    >
                      <Ban className="h-3.5 w-3.5 text-red-600" />
                      {t("certificates.revokeButton")}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={manageMut.isPending}
                      onClick={() =>
                        void manageMut.mutateAsync({
                          action: "restore",
                          certificateId: cert.id,
                        })
                      }
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-brand-teal" />
                      {t("certificates.restoreButton")}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <DigitalCertificateModal
        open={Boolean(previewCert)}
        onOpenChange={(open) => !open && setPreviewCert(null)}
        certificate={previewCert}
      />
    </Card>
  );
}
