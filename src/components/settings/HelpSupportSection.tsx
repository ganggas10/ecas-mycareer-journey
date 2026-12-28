import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquare,
  Send,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useSupportTickets } from "@/hooks/useSettings";
import { settingsService } from "@/services/settings.service";

export function HelpSupportSection() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data: tickets = [], refetch } = useSupportTickets(userId ?? undefined);

  const [ticketType, setTicketType] = useState<"support" | "bug_report" | "feedback">("support");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [legalModal, setLegalModal] = useState<"terms" | "privacy" | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const locale = i18n.language === "id" ? "id-ID" : "en-US";

  const faqs = t("home.faqs", { returnObjects: true }) as Array<{ q: string; a: string }>;

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    setSubmitting(true);
    setBanner(null);
    try {
      await settingsService.createSupportTicket({
        userId,
        ticketType,
        subject,
        message,
      });
      setSubject("");
      setMessage("");
      await refetch();
      setBanner({ type: "success", text: t("settingsCenter.help.ticketSubmitted") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={
            banner.type === "success"
              ? "flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-800"
              : "flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700"
          }
        >
          {banner.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* FAQ Accordion */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <HelpCircle className="h-4 w-4 text-brand-teal" />
            {t("settingsCenter.help.faqTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {faqs.map((f) => (
            <details
              key={f.q}
              className="group rounded-xl border border-border bg-brand-surface p-3.5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold text-brand-ink sm:text-sm">
                <span>{f.q}</span>
                <span className="text-base text-brand-teal transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 text-xs leading-relaxed text-brand-muted">{f.a}</p>
            </details>
          ))}
        </CardContent>
      </Card>

      {/* Support / Report Bug / Feedback Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageSquare className="h-4 w-4 text-brand-navy" />
            {t("settingsCenter.help.ticketTitle")}
          </CardTitle>
          <CardDescription>{t("settingsCenter.help.ticketDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(e) => void handleSubmitTicket(e)} className="space-y-4">
            <div className="max-w-sm space-y-1.5">
              <Label htmlFor="help-type">{t("settingsCenter.help.ticketTypeLabel")}</Label>
              <select
                id="help-type"
                value={ticketType}
                onChange={(e) =>
                  setTicketType(e.target.value as "support" | "bug_report" | "feedback")
                }
                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-brand-ink"
              >
                <option value="support">{t("settingsCenter.help.types.support")}</option>
                <option value="bug_report">{t("settingsCenter.help.types.bug_report")}</option>
                <option value="feedback">{t("settingsCenter.help.types.feedback")}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="help-subject">{t("settingsCenter.help.subjectLabel")}</Label>
              <Input
                id="help-subject"
                required
                minLength={3}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={t("settingsCenter.help.subjectPlaceholder")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="help-msg">{t("settingsCenter.help.messageLabel")}</Label>
              <Textarea
                id="help-msg"
                required
                minLength={10}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t("settingsCenter.help.messagePlaceholder")}
              />
            </div>

            <Button type="submit" variant="teal" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {t("settingsCenter.help.submitTicketButton")}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Submitted Tickets History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("settingsCenter.help.myTicketsTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {tickets.length === 0 ? (
            <p className="text-xs text-brand-muted">{t("settingsCenter.help.noTickets")}</p>
          ) : (
            <div className="space-y-2.5">
              {tickets.map((tk) => (
                <div
                  key={tk.id}
                  className="rounded-xl border border-border bg-brand-surface p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">
                        {t(`settingsCenter.help.types.${tk.ticket_type}`)}
                      </Badge>
                      <span className="font-bold text-brand-ink">{tk.subject}</span>
                    </div>
                    <Badge variant={tk.status === "resolved" ? "teal" : "purple"}>
                      {tk.status}
                    </Badge>
                  </div>
                  <p className="mt-1.5 text-brand-muted">{tk.message}</p>
                  <p className="mt-1 text-[11px] text-brand-muted">
                    {new Date(tk.created_at).toLocaleString(locale)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Legal Policies */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4 text-brand-purple" />
            {t("settingsCenter.help.legalTitle")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" onClick={() => setLegalModal("terms")}>
            {t("settingsCenter.help.termsButton")}
          </Button>
          <Button type="button" variant="outline" onClick={() => setLegalModal("privacy")}>
            {t("settingsCenter.help.privacyPolicyButton")}
          </Button>
        </CardContent>
      </Card>

      <Dialog open={Boolean(legalModal)} onOpenChange={(o) => !o && setLegalModal(null)}>
        <DialogContent className="max-w-lg">
          <DialogTitle>
            {legalModal === "terms"
              ? t("settingsCenter.help.termsButton")
              : t("settingsCenter.help.privacyPolicyButton")}
          </DialogTitle>
          <DialogDescription className="mt-2 leading-relaxed">
            {legalModal === "terms"
              ? t("settingsCenter.help.termsBody")
              : t("settingsCenter.help.privacyPolicyBody")}
          </DialogDescription>
          <div className="mt-5 flex justify-end">
            <Button type="button" variant="navy" onClick={() => setLegalModal(null)}>
              {t("actions.close")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
