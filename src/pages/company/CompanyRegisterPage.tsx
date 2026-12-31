import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AlertCircle, Building2, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCompanyMutations, useMyCompany } from "@/hooks/useCompany";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const INDUSTRIES = [
  "technology",
  "design",
  "marketing",
  "finance",
  "education",
  "ecommerce",
  "healthcare",
  "manufacturing",
  "consulting",
  "other",
];

const SIZES = ["1-10", "11-50", "51-200", "201-500", "500+"] as const;

export default function CompanyRegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId, email, isAdmin, isCompany, refreshAuth } = useAuth();
  const { data: existingCompany, isLoading } = useMyCompany(userId ?? undefined);
  const { registerCompany } = useCompanyMutations(userId ?? undefined);

  const [form, setForm] = useState({
    name: "",
    tagline: "",
    industry: "technology",
    company_size: "1-10" as (typeof SIZES)[number],
    location: "",
    website_url: "",
    contact_email: email ?? "",
    verification_document_url: "",
    description: "",
  });
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (email && !form.contact_email) {
      setForm((prev) => ({ ...prev, contact_email: email }));
    }
  }, [email, form.contact_email]);

  useEffect(() => {
    if (isAdmin) {
      navigate("/admin", { replace: true });
      return;
    }
    if (!isLoading && (existingCompany || isCompany)) {
      navigate("/company", { replace: true });
    }
  }, [existingCompany, isAdmin, isCompany, isLoading, navigate]);

  if (isLoading) return <LoadingSpinner />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (form.name.trim().length < 2) {
      setErrorMsg(t("validation.nameMin"));
      return;
    }
    try {
      await registerCompany.mutateAsync({
        name: form.name,
        tagline: form.tagline,
        industry: form.industry,
        company_size: form.company_size,
        location: form.location,
        website_url: form.website_url || null,
        contact_email: form.contact_email,
        verification_document_url: form.verification_document_url || null,
        description: form.description,
      });
      await refreshAuth();
      navigate("/company", { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t("status.errorGeneric"));
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("company.eyebrow")}
        title={t("company.registerTitle")}
        description={t("company.registerSubtitle")}
      />

      <div className="container max-w-3xl py-8">
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-brand-teal/30 bg-brand-teal/5 p-4 text-xs text-brand-ink">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-teal" />
          <p className="leading-relaxed">{t("company.verificationPolicyNotice")}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-brand-teal" />
              {t("company.formCardTitle")}
            </CardTitle>
            <CardDescription>{t("company.formCardDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            {errorMsg && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="comp-name">{t("company.fields.name")} *</Label>
                  <Input
                    id="comp-name"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={t("company.placeholders.name")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="comp-tagline">{t("company.fields.tagline")}</Label>
                  <Input
                    id="comp-tagline"
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                    placeholder={t("company.placeholders.tagline")}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="comp-industry">{t("company.fields.industry")}</Label>
                  <select
                    id="comp-industry"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {t(`company.industries.${ind}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="comp-size">{t("company.fields.size")}</Label>
                  <select
                    id="comp-size"
                    value={form.company_size}
                    onChange={(e) =>
                      setForm({ ...form, company_size: e.target.value as (typeof SIZES)[number] })
                    }
                    className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s} {t("company.employeesUnit")}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="comp-location">{t("company.fields.location")} *</Label>
                  <Input
                    id="comp-location"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder={t("company.placeholders.location")}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="comp-email">{t("company.fields.contactEmail")} *</Label>
                  <Input
                    id="comp-email"
                    type="email"
                    required
                    value={form.contact_email}
                    onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                    placeholder="hr@perusahaan.com"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="comp-website">{t("company.fields.website")}</Label>
                  <Input
                    id="comp-website"
                    type="url"
                    value={form.website_url}
                    onChange={(e) => setForm({ ...form, website_url: e.target.value })}
                    placeholder="https://perusahaan.com"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="comp-doc">{t("company.fields.verificationDoc")}</Label>
                <Input
                  id="comp-doc"
                  type="url"
                  value={form.verification_document_url}
                  onChange={(e) => setForm({ ...form, verification_document_url: e.target.value })}
                  placeholder={t("company.placeholders.verificationDoc")}
                />
                <p className="text-xs text-brand-muted">{t("company.hints.verificationDoc")}</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="comp-desc">{t("company.fields.description")}</Label>
                <Textarea
                  id="comp-desc"
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder={t("company.placeholders.description")}
                />
              </div>

              <Button
                type="submit"
                variant="teal"
                className="w-full"
                disabled={registerCompany.isPending}
              >
                {registerCompany.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {t("company.registerSubmit")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
