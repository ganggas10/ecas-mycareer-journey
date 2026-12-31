import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  User,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QrCodeSvg } from "@/components/certificates/QrCodeSvg";
import {
  certificateService,
  type PublicCertificateVerification,
} from "@/services/certificate.service";

export default function PublicVerifyCertificatePage() {
  const { code: paramCode } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";

  const [inputCode, setInputCode] = useState(paramCode ?? "");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PublicCertificateVerification | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runVerify = async (rawCode: string) => {
    const clean = rawCode.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await certificateService.publicVerifyCertificate(clean);
      setResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t("status.errorGeneric"));
      setResult(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (paramCode) {
      setInputCode(paramCode);
      void runVerify(paramCode);
    } else {
      setResult(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramCode]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = inputCode.trim();
    if (!clean) return;
    navigate(`/verify/${encodeURIComponent(clean)}`);
  };

  const issuedDate = result?.issued_at
    ? new Date(result.issued_at).toLocaleDateString(isId ? "id-ID" : "en-US", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  const verifyUrl = result?.verification_code
    ? certificateService.buildVerificationUrl(result.verification_code)
    : "";

  return (
    <div>
      <PageHeader
        eyebrow={t("certificates.publicVerifyEyebrow")}
        title={t("certificates.publicVerifyTitle")}
        description={t("certificates.publicVerifySubtitle")}
      />

      <div className="container max-w-3xl space-y-6 py-10">
        {/* Search Form */}
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base text-brand-navy">
              <ShieldCheck className="h-5 w-5 text-brand-teal" />
              {t("certificates.lookupTitle")}
            </CardTitle>
            <CardDescription>{t("certificates.lookupDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
              <Input
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                placeholder={t("certificates.codePlaceholder")}
                className="font-mono"
              />
              <Button type="submit" variant="navy" disabled={loading || !inputCode.trim()}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                {t("certificates.verifyButton")}
              </Button>
            </form>
          </CardContent>
        </Card>

        {errorMsg && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="flex items-center gap-3 p-4 text-sm text-red-700">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <span>{errorMsg}</span>
            </CardContent>
          </Card>
        )}

        {/* Verification Result */}
        {!loading && result && (
          <>
            {!result.found ? (
              <Card className="border-amber-300 bg-amber-50/70">
                <CardContent className="flex items-start gap-3 p-6">
                  <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-amber-900">
                      {t("certificates.notFoundTitle")}
                    </h3>
                    <p className="text-sm text-amber-800">{t("certificates.notFoundDesc")}</p>
                  </div>
                </CardContent>
              </Card>
            ) : !result.valid || result.status === "revoked" ? (
              <Card className="border-red-300 bg-red-50/70">
                <CardContent className="space-y-3 p-6">
                  <div className="flex items-start gap-3">
                    <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-red-900">
                        {t("certificates.revokedTitle")}
                      </h3>
                      <p className="text-sm text-red-800">
                        {t("certificates.revokedDesc", {
                          number: result.certificate_number,
                        })}
                      </p>
                      {result.revoked_reason && (
                        <p className="text-xs font-medium text-red-700">
                          {t("certificates.revokedReason", { reason: result.revoked_reason })}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card className="overflow-hidden border-2 border-brand-teal/40 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-brand-navy px-6 py-4 text-white">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-5 w-5 text-brand-teal" />
                    <span className="text-sm font-bold">{t("certificates.validBanner")}</span>
                  </div>
                  <Badge variant="teal">{t("certificates.statusVerified")}</Badge>
                </div>

                <CardContent className="space-y-6 p-6">
                  <div className="grid gap-6 md:grid-cols-12">
                    <div className="space-y-4 md:col-span-8">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                          {t("certificates.holderLabel")}
                        </p>
                        <div className="mt-1 flex items-center gap-2.5">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-navy/10 text-brand-navy">
                            <User className="h-4 w-4" />
                          </div>
                          <p className="text-xl font-extrabold text-brand-navy">
                            {result.holder_name}
                          </p>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                          {result.source_type === "course"
                            ? t("certificates.programLabel")
                            : t("certificates.assessmentLabel")}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <p className="flex items-center gap-2 text-lg font-bold text-brand-teal">
                            <Award className="h-5 w-5 shrink-0" />
                            {isId ? result.course_title_id : result.course_title_en}
                          </p>
                          {result.score_percentage !== null &&
                            result.score_percentage !== undefined && (
                              <Badge variant="navy">
                                {t("certificates.scoreShort", {
                                  score: Math.round(Number(result.score_percentage)),
                                })}
                              </Badge>
                            )}
                        </div>
                      </div>

                      <div className="grid gap-3 rounded-xl border border-border bg-brand-surface p-4 text-xs sm:grid-cols-2">
                        <div>
                          <p className="text-brand-muted">{t("certificates.numberLabel")}</p>
                          <p className="mt-0.5 font-mono font-bold text-brand-ink">
                            {result.certificate_number}
                          </p>
                        </div>
                        <div>
                          <p className="text-brand-muted">{t("certificates.codeLabel")}</p>
                          <p className="mt-0.5 font-mono font-bold text-brand-ink">
                            {result.verification_code}
                          </p>
                        </div>
                        <div>
                          <p className="text-brand-muted">{t("certificates.issuedDateLabel")}</p>
                          <p className="mt-0.5 font-semibold text-brand-ink">{issuedDate}</p>
                        </div>
                        <div>
                          <p className="text-brand-muted">{t("certificates.issuerLabel")}</p>
                          <p className="mt-0.5 font-semibold text-brand-ink">
                            {result.issued_by || "MyCareer Journey"}
                          </p>
                        </div>
                      </div>

                      {result.public_portfolio_slug && (
                        <Button size="sm" variant="outline" asChild>
                          <Link to={`/portfolio/${result.public_portfolio_slug}`}>
                            <ExternalLink className="h-4 w-4" />
                            {t("certificates.viewPublicPortfolio")}
                          </Link>
                        </Button>
                      )}
                    </div>

                    <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-white p-4 text-center md:col-span-4">
                      <QrCodeSvg
                        value={verifyUrl}
                        size={148}
                        fgColor="#0f2942"
                        bgColor="#ffffff"
                        ariaLabel={`QR ${result.verification_code}`}
                      />
                      <p className="mt-2 font-mono text-[11px] font-bold text-slate-800">
                        {result.verification_code}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {t("certificates.scanToVerify")}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
