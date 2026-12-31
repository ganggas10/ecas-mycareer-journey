import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle2, Clock, Loader2, Mail, Send, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { securitySupportService } from "@/services/security-support.service";

interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export default function ContactPage() {
  const { t } = useTranslation();
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, t("validation.nameMin")),
        email: z.string().trim().email(t("validation.invalidEmail")),
        subject: z.string().trim().min(4, t("validation.subjectMin")),
        message: z.string().trim().min(15, t("validation.messageMin")),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values: ContactFormValues) {
    setSubmitError(null);
    setSubmittedId(null);
    try {
      const id = await securitySupportService.submitContactMessage(values);
      setSubmittedId(id);
      reset();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : t("status.errorGeneric"));
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow={t("contact.eyebrow")}
        title={t("contact.title")}
        description={t("contact.description")}
      />

      <div className="container grid gap-8 py-12 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <h2 className="text-lg font-bold text-brand-navy">{t("contact.channelsTitle")}</h2>

          <Card>
            <CardHeader className="flex flex-row items-start gap-3 space-y-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-teal/10 text-brand-teal">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base">{t("contact.supportEmailTitle")}</CardTitle>
                <CardDescription className="pt-1">{t("contact.supportEmailDesc")}</CardDescription>
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start gap-3 space-y-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-navy/10 text-brand-navy">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base">{t("contact.privacyTitle")}</CardTitle>
                <CardDescription className="pt-1">{t("contact.privacyDesc")}</CardDescription>
              </div>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-start gap-3 space-y-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-purple/10 text-brand-purple">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-base">{t("contact.hoursTitle")}</CardTitle>
                <CardDescription className="pt-1">{t("contact.hoursDesc")}</CardDescription>
              </div>
            </CardHeader>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{t("contact.formTitle")}</CardTitle>
            <CardDescription>{t("contact.dbSavedNotice")}</CardDescription>
          </CardHeader>
          <CardContent>
            {submittedId && (
              <div className="mb-5 rounded-xl border border-brand-teal/30 bg-brand-teal/10 p-4 text-sm">
                <p className="flex items-center gap-2 font-bold text-brand-navy">
                  <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                  {t("contact.sentSuccessTitle")}
                </p>
                <p className="mt-1 text-xs text-brand-muted">
                  {t("contact.sentSuccessDesc", { ticket: submittedId.slice(0, 8).toUpperCase() })}
                </p>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="contact-name">{t("contact.nameLabel")}</Label>
                  <Input
                    id="contact-name"
                    placeholder={t("contact.namePlaceholder")}
                    {...register("name")}
                  />
                  {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-email">{t("contact.emailLabel")}</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    placeholder={t("contact.emailPlaceholder")}
                    {...register("email")}
                  />
                  {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-subject">{t("contact.subjectLabel")}</Label>
                <Input
                  id="contact-subject"
                  placeholder={t("contact.subjectPlaceholder")}
                  {...register("subject")}
                />
                {errors.subject && (
                  <p className="text-xs text-red-600">{errors.subject.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-message">{t("contact.messageLabel")}</Label>
                <Textarea
                  id="contact-message"
                  rows={4}
                  placeholder={t("contact.messagePlaceholder")}
                  {...register("message")}
                />
                {errors.message && (
                  <p className="text-xs text-red-600">{errors.message.message}</p>
                )}
              </div>

              <Button type="submit" variant="navy" disabled={isSubmitting}>
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                {t("contact.sendMessageButton")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
