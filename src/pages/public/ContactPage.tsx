import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Clock, Mail, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export default function ContactPage() {
  const { t } = useTranslation();
  const [validatedDraft, setValidatedDraft] = useState<ContactFormValues | null>(null);

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(2, t("validation.nameMin")),
        email: z.string().trim().email(t("validation.invalidEmail")),
        subject: z.string().trim().min(4, t("validation.subjectMin")),
        message: z.string().trim().min(15, t("validation.messageMin")),
      }),
    [t]
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(schema),
  });

  function onSubmit(values: ContactFormValues) {
    setValidatedDraft(values);
  }

  const mailtoHref = validatedDraft
    ? `mailto:support@mycareerjourney.com?subject=${encodeURIComponent(
        validatedDraft.subject
      )}&body=${encodeURIComponent(
        `${validatedDraft.name} (${validatedDraft.email})\n\n${validatedDraft.message}`
      )}`
    : "";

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
            <CardDescription>{t("contact.formNotice")}</CardDescription>
          </CardHeader>
          <CardContent>
            {validatedDraft && (
              <div className="mb-5 rounded-xl border border-brand-teal/30 bg-brand-teal/5 p-4 text-sm">
                <p className="flex items-center gap-2 font-bold text-brand-navy">
                  <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                  {t("contact.draftReadyTitle")}
                </p>
                <p className="mt-1 text-xs text-brand-muted">{t("contact.draftReadyDesc")}</p>
                <Button variant="teal" size="sm" className="mt-3" asChild>
                  <a href={mailtoHref}>{t("actions.openEmailClient")}</a>
                </Button>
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
                {errors.subject && <p className="text-xs text-red-600">{errors.subject.message}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="contact-message">{t("contact.messageLabel")}</Label>
                <Textarea
                  id="contact-message"
                  rows={4}
                  placeholder={t("contact.messagePlaceholder")}
                  {...register("message")}
                />
                {errors.message && <p className="text-xs text-red-600">{errors.message.message}</p>}
              </div>

              <Button type="submit" variant="navy">
                <Mail className="h-4 w-4" />
                {t("actions.openEmailClient")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
