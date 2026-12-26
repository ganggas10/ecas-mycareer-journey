import { useTranslation } from "react-i18next";
import { Award, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { CertificateWithCourse } from "@/services/portfolio.service";

interface CertificateCardProps {
  certificate: CertificateWithCourse;
}

export function CertificateCard({ certificate }: CertificateCardProps) {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const courseTitle = isId ? certificate.course_title_id : certificate.course_title_en;
  const issuedDate = new Date(certificate.issued_at).toLocaleDateString(
    isId ? "id-ID" : "en-US",
    { day: "numeric", month: "short", year: "numeric" },
  );

  return (
    <Card className="overflow-hidden border-teal-200/80 bg-gradient-to-br from-white to-teal-50/40">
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

        <h3 className="text-sm font-bold leading-snug text-brand-ink">{courseTitle}</h3>

        <div className="space-y-1 text-xs text-brand-muted">
          <p className="font-mono">{t("portfolio.certificateNo", { number: certificate.certificate_number })}</p>
          <p className="font-mono">{t("portfolio.verificationCode", { code: certificate.verification_code })}</p>
        </div>
      </CardContent>
    </Card>
  );
}
