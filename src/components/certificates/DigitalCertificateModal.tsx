import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Award,
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { QrCodeSvg } from "@/components/certificates/QrCodeSvg";
import { drawQrToCanvas, renderQrSvgString } from "@/lib/qrcode";
import { certificateService } from "@/services/certificate.service";

export interface DigitalCertificateData {
  certificate_number: string;
  verification_code: string;
  issued_at: string;
  holder_name: string;
  course_title_id: string;
  course_title_en: string;
  issued_by?: string;
  status?: "active" | "revoked";
  source_type?: "assessment" | "course";
  score_percentage?: number | null;
}

interface DigitalCertificateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  certificate: DigitalCertificateData | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export function DigitalCertificateModal({
  open,
  onOpenChange,
  certificate,
}: DigitalCertificateModalProps) {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const [copied, setCopied] = useState(false);

  if (!certificate) return null;

  const verifyUrl = certificateService.buildVerificationUrl(certificate.verification_code);
  const courseTitle = isId ? certificate.course_title_id : certificate.course_title_en;
  const issuer = certificate.issued_by || "MyCareer Journey";
  const isAssessment = certificate.source_type !== "course";
  const scoreText =
    certificate.score_percentage !== null && certificate.score_percentage !== undefined
      ? `${Math.round(Number(certificate.score_percentage))}%`
      : null;
  const certHeading = isAssessment
    ? isId
      ? "SERTIFIKAT ASESMEN KOMPETENSI"
      : "ASSESSMENT CERTIFICATE"
    : isId
      ? "SERTIFIKAT PENYELESAIAN"
      : "CERTIFICATE OF COMPLETION";
  const certAchievementLine = isAssessment
    ? isId
      ? "Atas keberhasilannya menyelesaikan ujian asesmen:"
      : "For successfully completing the official competency assessment:"
    : isId
      ? "Atas keberhasilannya menyelesaikan program pembelajaran:"
      : "For successfully completing the structured learning program:";
  const issuedDate = new Date(certificate.issued_at).toLocaleDateString(
    isId ? "id-ID" : "en-US",
    { day: "numeric", month: "long", year: "numeric" },
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleDownloadPng = () => {
    const W = 2240;
    const H = 1580;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background gradient (soft ivory/slate)
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, "#ffffff");
    bgGrad.addColorStop(1, "#f0fdfa");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Outer navy frame
    ctx.strokeStyle = "#0f2942";
    ctx.lineWidth = 28;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    // Inner teal accent frame
    ctx.strokeStyle = "#14b8a6";
    ctx.lineWidth = 6;
    ctx.strokeRect(86, 86, W - 172, H - 172);

    // Corner gold/teal decorative accents
    const corners = [
      [86, 86, 1, 1],
      [W - 86, 86, -1, 1],
      [86, H - 86, 1, -1],
      [W - 86, H - 86, -1, -1],
    ];
    ctx.fillStyle = "#0f2942";
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + dx * 120, cy);
      ctx.lineTo(cx, cy + dy * 120);
      ctx.closePath();
      ctx.fill();
    }

    // Header brand ribbon
    ctx.fillStyle = "#0f2942";
    ctx.font = "700 44px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("MYCAREER JOURNEY", W / 2, 230);

    ctx.fillStyle = "#0d9488";
    ctx.font = "600 24px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText("START FROM ZERO. GROW INTO SOMEONE.", W / 2, 275);

    // Title
    ctx.fillStyle = "#0f2942";
    ctx.font = "800 76px Georgia, serif";
    ctx.fillText(certHeading, W / 2, 430);

    // Divider line
    ctx.strokeStyle = "#14b8a6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 220, 475);
    ctx.lineTo(W / 2 + 220, 475);
    ctx.stroke();

    // Subtitle
    ctx.fillStyle = "#475569";
    ctx.font = "500 32px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(
      isId ? "Diberikan dengan bangga kepada" : "This certificate is proudly presented to",
      W / 2,
      560,
    );

    // Recipient name
    ctx.fillStyle = "#0f2942";
    ctx.font = "800 92px Georgia, serif";
    ctx.fillText(certificate.holder_name, W / 2, 695);

    // Underline below name
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 420, 735);
    ctx.lineTo(W / 2 + 420, 735);
    ctx.stroke();

    // Description
    ctx.fillStyle = "#475569";
    ctx.font = "500 32px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(certAchievementLine, W / 2, 820);

    // Course / Assessment Title (wrapped up to 2 lines)
    ctx.fillStyle = "#0d9488";
    ctx.font = "700 54px system-ui, -apple-system, Segoe UI, sans-serif";
    const lines = wrapCanvasText(ctx, courseTitle, W - 440, 2);
    lines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, 915 + idx * 70);
    });

    if (scoreText) {
      ctx.fillStyle = "#0f2942";
      ctx.font = "700 34px system-ui, -apple-system, Segoe UI, sans-serif";
      ctx.fillText(
        `${isId ? "Skor Hasil Tes Asesmen" : "Official Assessment Score"}: ${scoreText}`,
        W / 2,
        1065,
      );
    }

    // Footer left: Issue Date & Signature
    ctx.textAlign = "left";
    ctx.fillStyle = "#0f2942";
    ctx.font = "700 32px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(issuer, 200, 1290);
    ctx.fillStyle = "#64748b";
    ctx.font = "500 24px system-ui, -apple-system, Segoe UI, sans-serif";
    ctx.fillText(
      isId ? "Penerbit Resmi Terverifikasi" : "Official Verified Issuer",
      200,
      1332,
    );
    ctx.fillText(`${isId ? "Tanggal Terbit" : "Issued On"}: ${issuedDate}`, 200, 1380);
    ctx.fillText(`No: ${certificate.certificate_number}`, 200, 1420);

    // Footer center: Verified seal badge
    ctx.beginPath();
    ctx.arc(W / 2, 1320, 96, 0, Math.PI * 2);
    ctx.fillStyle = "#0f2942";
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#14b8a6";
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 24px system-ui, sans-serif";
    ctx.fillText("VERIFIED", W / 2, 1312);
    ctx.fillStyle = "#5eead4";
    ctx.font = "700 20px system-ui, sans-serif";
    ctx.fillText("DIGITAL SEAL", W / 2, 1344);

    // Footer right: Scannable QR Code
    const qrSize = 230;
    const qrX = W - 200 - qrSize;
    const qrY = 1175;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 3;
    ctx.strokeRect(qrX - 12, qrY - 12, qrSize + 24, qrSize + 24);
    drawQrToCanvas(ctx, verifyUrl, qrX, qrY, qrSize, "#0f2942", "#ffffff");

    ctx.textAlign = "right";
    ctx.fillStyle = "#475569";
    ctx.font = "600 22px monospace";
    ctx.fillText(certificate.verification_code, W - 194, qrY + qrSize + 44);
    ctx.font = "500 20px system-ui, sans-serif";
    ctx.fillText(
      isId ? "Pindai QR untuk verifikasi keaslian" : "Scan QR to verify authenticity",
      W - 194,
      qrY + qrSize + 74,
    );

    const link = document.createElement("a");
    link.download = `MyCareerJourney-${certificate.certificate_number}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handlePrintPdf = () => {
    const qrSvg = renderQrSvgString(verifyUrl, {
      size: 132,
      fgColor: "#0f2942",
      bgColor: "#ffffff",
      quietZone: 2,
    });

    const win = window.open("", "_blank", "width=1160,height=820");
    if (!win) return;

    win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Certificate ${escapeHtml(certificate.certificate_number)} — MyCareer Journey</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
    background: #f1f5f9;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .sheet {
    width: 297mm;
    height: 210mm;
    background: linear-gradient(135deg, #ffffff 0%, #f0fdfa 100%);
    padding: 12mm;
    position: relative;
  }
  .frame-outer {
    border: 5px solid #0f2942;
    height: 100%;
    padding: 5mm;
    display: flex;
  }
  .frame-inner {
    border: 2px solid #14b8a6;
    flex: 1;
    padding: 12mm 16mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    text-align: center;
  }
  .brand { font-size: 15pt; font-weight: 800; letter-spacing: 3px; color: #0f2942; }
  .tagline { font-size: 8.5pt; font-weight: 700; letter-spacing: 2px; color: #0d9488; margin-top: 4px; }
  .title { font-family: Georgia, serif; font-size: 30pt; font-weight: 700; color: #0f2942; margin-top: 10mm; }
  .divider { width: 80mm; height: 3px; background: #14b8a6; margin: 4mm auto; }
  .presented { font-size: 11pt; color: #475569; margin-top: 4mm; }
  .holder { font-family: Georgia, serif; font-size: 34pt; font-weight: 700; color: #0f2942; margin: 4mm auto 2mm; border-bottom: 1.5px solid #cbd5e1; display: inline-block; padding: 0 14mm 3mm; }
  .course-label { font-size: 11pt; color: #475569; margin-top: 4mm; }
  .course-title { font-size: 19pt; font-weight: 700; color: #0d9488; margin-top: 2mm; }
  .footer { display: flex; align-items: flex-end; justify-content: space-between; margin-top: 10mm; text-align: left; }
  .meta p { font-size: 9.5pt; color: #475569; line-height: 1.6; }
  .meta .issuer { font-size: 12pt; font-weight: 700; color: #0f2942; }
  .seal {
    width: 34mm; height: 34mm; border-radius: 999px;
    background: #0f2942; border: 3px solid #14b8a6;
    color: #fff; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    font-weight: 800; font-size: 9pt; letter-spacing: 1px;
  }
  .seal span { color: #5eead4; font-size: 7.5pt; margin-top: 2px; }
  .qr-box { text-align: right; }
  .qr-frame { display: inline-block; padding: 4px; background: #fff; border: 1px solid #cbd5e1; border-radius: 6px; }
  .qr-code-text { font-family: monospace; font-size: 8.5pt; color: #0f2942; margin-top: 4px; font-weight: 700; }
  .qr-hint { font-size: 7.5pt; color: #64748b; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="frame-outer">
      <div class="frame-inner">
        <div>
          <div class="brand">MYCAREER JOURNEY</div>
          <div class="tagline">START FROM ZERO. GROW INTO SOMEONE.</div>
          <div class="title">${escapeHtml(certHeading)}</div>
          <div class="divider"></div>
          <div class="presented">${escapeHtml(isId ? "Diberikan dengan bangga kepada" : "This certificate is proudly presented to")}</div>
          <div class="holder">${escapeHtml(certificate.holder_name)}</div>
          <div class="course-label">${escapeHtml(certAchievementLine)}</div>
          <div class="course-title">${escapeHtml(courseTitle)}</div>
          ${scoreText ? `<div style="margin-top:3mm;font-size:12pt;font-weight:700;color:#0f2942;">${escapeHtml(isId ? "Skor Hasil Tes Asesmen" : "Official Assessment Score")}: ${escapeHtml(scoreText)}</div>` : ""}
        </div>
        <div class="footer">
          <div class="meta">
            <p class="issuer">${escapeHtml(issuer)}</p>
            <p>${escapeHtml(isId ? "Penerbit Resmi Terverifikasi" : "Official Verified Issuer")}</p>
            <p>${escapeHtml(isId ? "Tanggal Terbit" : "Issued On")}: ${escapeHtml(issuedDate)}</p>
            <p>No: ${escapeHtml(certificate.certificate_number)}</p>
          </div>
          <div class="seal">VERIFIED<span>DIGITAL SEAL</span></div>
          <div class="qr-box">
            <div class="qr-frame">${qrSvg}</div>
            <div class="qr-code-text">${escapeHtml(certificate.verification_code)}</div>
            <div class="qr-hint">${escapeHtml(isId ? "Pindai QR untuk verifikasi publik" : "Scan QR for public verification")}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };</script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto p-4 sm:p-6">
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 pr-8">
            <div>
              <DialogTitle className="flex items-center gap-2 text-lg text-brand-navy">
                <Award className="h-5 w-5 text-brand-teal" />
                {t("certificates.modalTitle")}
              </DialogTitle>
              <DialogDescription className="text-xs">
                {t("certificates.modalSubtitle")}
              </DialogDescription>
            </div>
            <Badge variant={certificate.status === "revoked" ? "outline" : "teal"}>
              <ShieldCheck className="h-3 w-3" />
              {certificate.status === "revoked"
                ? t("certificates.statusRevoked")
                : t("certificates.statusVerified")}
            </Badge>
          </div>

          {/* Official Certificate Preview Card */}
          <div className="rounded-2xl border-4 border-brand-navy bg-gradient-to-br from-white to-teal-50/70 p-2 shadow-card dark:from-slate-900 dark:to-slate-900">
            <div className="rounded-xl border-2 border-brand-teal/60 bg-white p-5 text-slate-900 sm:p-8">
              <div className="text-center">
                <p className="text-xs font-extrabold tracking-[0.25em] text-[#0f2942]">
                  MYCAREER JOURNEY
                </p>
                <p className="mt-1 text-[10px] font-bold tracking-[0.18em] text-[#0d9488]">
                  START FROM ZERO. GROW INTO SOMEONE.
                </p>

                <h2 className="mt-5 font-serif text-xl font-bold tracking-wide text-[#0f2942] sm:text-3xl">
                  {certHeading}
                </h2>
                <div className="mx-auto my-3 h-0.5 w-28 bg-[#14b8a6]" />

                <p className="text-xs text-slate-600 sm:text-sm">
                  {isId
                    ? "Diberikan dengan bangga kepada"
                    : "This certificate is proudly presented to"}
                </p>
                <p className="mt-2 inline-block border-b border-slate-300 px-6 pb-1.5 font-serif text-2xl font-bold text-[#0f2942] sm:text-4xl">
                  {certificate.holder_name}
                </p>

                <p className="mt-4 text-xs text-slate-600 sm:text-sm">{certAchievementLine}</p>
                <p className="mt-1.5 text-base font-bold text-[#0d9488] sm:text-xl">
                  {courseTitle}
                </p>
                {scoreText && (
                  <p className="mt-2 inline-flex items-center rounded-full border border-[#14b8a6]/40 bg-[#f0fdfa] px-4 py-1 text-xs font-bold text-[#0f2942]">
                    {isId ? "Skor Tes Asesmen" : "Assessment Score"}: {scoreText}
                  </p>
                )}
              </div>

              <div className="mt-8 flex flex-col items-center justify-between gap-5 border-t border-slate-200 pt-5 sm:flex-row sm:items-end">
                <div className="space-y-0.5 text-center text-xs text-slate-600 sm:text-left">
                  <p className="text-sm font-bold text-[#0f2942]">{issuer}</p>
                  <p>{isId ? "Penerbit Resmi Terverifikasi" : "Official Verified Issuer"}</p>
                  <p>
                    {isId ? "Tanggal Terbit" : "Issued On"}: {issuedDate}
                  </p>
                  <p className="font-mono text-[11px] font-semibold text-[#0f2942]">
                    {certificate.certificate_number}
                  </p>
                </div>

                <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-full border-2 border-[#14b8a6] bg-[#0f2942] text-center text-white shadow-sm">
                  <ShieldCheck className="h-5 w-5 text-[#5eead4]" />
                  <span className="mt-0.5 text-[9px] font-extrabold tracking-wider">VERIFIED</span>
                </div>

                <div className="flex flex-col items-center sm:items-end">
                  <div className="rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
                    <QrCodeSvg
                      value={verifyUrl}
                      size={92}
                      fgColor="#0f2942"
                      bgColor="#ffffff"
                      ariaLabel={`QR ${certificate.verification_code}`}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] font-bold text-[#0f2942]">
                    {certificate.verification_code}
                  </p>
                  <p className="text-[10px] text-slate-500">
                    {t("certificates.scanToVerify")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="navy" size="sm" onClick={handlePrintPdf}>
                <Printer className="h-4 w-4" />
                {t("certificates.downloadPdf")}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={handleDownloadPng}>
                <Download className="h-4 w-4" />
                {t("certificates.downloadPng")}
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => void handleCopyLink()}>
                {copied ? <Check className="h-4 w-4 text-brand-teal" /> : <Copy className="h-4 w-4" />}
                {copied ? t("certificates.linkCopied") : t("certificates.copyVerifyLink")}
              </Button>
              <Button type="button" variant="outline" size="sm" asChild>
                <Link
                  to={`/verify/${encodeURIComponent(certificate.verification_code)}`}
                  target="_blank"
                >
                  <ExternalLink className="h-4 w-4" />
                  {t("certificates.openPublicVerify")}
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
