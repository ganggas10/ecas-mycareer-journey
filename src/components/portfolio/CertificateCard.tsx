import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Award, ExternalLink, Eye, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DigitalCertificateModal } from "@/components/certificates/DigitalCertificateModal";
import type { CertificateWithCourse } from "@/services/portfolio.service";

interface CertificateCardProps {
  certificate: CertificateWithCourse;
  holderName?: string;
}

export function CertificateCard({ certificate, holderName }: CertificateCardProps) {
  const { t, i18n } = useTranslation();
  const [modalOpen, setModalOpen] = useState(false);
  const isId = i18n.language === "id";
  const courseTitle = isId ? certificate.course_title_id : certificate.course_title_en;
  const issuedDate = new Date(certificate.issued_at).toLocaleDateString(
    isId ? "id-ID" : "en-US",
    { day: "numeric", month: "short", year: "numeric" },
  );

  return (
    <>
      <Card className="overflow-hidden border-teal-200/80 bg-gradient-to-br from-white to-teal-50/40 dark:from-slate-900 dark:to-slate-900">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-teal/15 text-brand-teal">
              <Award className="h-5 w-5" />
            </div>
            <Badge variant="teal">
              <ShieldCheck className="h-3 w-3" />
              {t("portfolio.issuedOn", { date: issuedDate })}
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-bold leading-snug text-brand-ink">{courseTitle}</h3>
            {certificate.score_percentage !== null && certificate.score_percentage !== undefined && (
              <Badge variant="navy">
                {t("certificates.scoreShort", {
                  score: Math.round(Number(certificate.score_percentage)),
                })}
              </Badge>
            )}
          </div>

          <div className="space-y-1 text-xs text-brand-muted">
            <p className="font-mono">
              {t("portfolio.certificateNo", { number: certificate.certificate_number })}
            </p>
            <p className="font-mono">
              {t("portfolio.verificationCode", { code: certificate.verification_code })}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="navy"
              onClick={() => setModalOpen(true)}
            >
              <Eye className="h-3.5 w-3.5" />
              {t("certificates.viewDownloadButton")}
            </Button>
            <Button type="button" size="sm" variant="outline" asChild>
              <Link
                to={`/verify/${encodeURIComponent(certificate.verification_code)}`}
                target="_blank"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {t("certificates.verifyBadgeButton")}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      <DigitalCertificateModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        certificate={{
          certificate_number: certificate.certificate_number,
          verification_code: certificate.verification_code,
          issued_at: certificate.issued_at,
          holder_name: holderName || "MyCareer Journey Member",
          course_title_id: certificate.course_title_id,
          course_title_en: certificate.course_title_en,
          issued_by: certificate.issued_by,
          status: certificate.status,
          source_type: certificate.source_type,
          score_percentage: certificate.score_percentage,
        }}
      />
    </>
  );
}
