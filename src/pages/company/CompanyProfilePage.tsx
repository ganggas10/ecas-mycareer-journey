import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Building2, CheckCircle2, Loader2, Save, Upload } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCompanyMutations, useMyCompany } from "@/hooks/useCompany";
import { companyService } from "@/services/company.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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

export default function CompanyProfilePage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { data: company, isLoading, error, refetch } = useMyCompany(userId ?? undefined);
  const { updateCompany } = useCompanyMutations(userId ?? undefined, company?.id);

  const [form, setForm] = useState({
    name: "",
    tagline: "",
    description: "",
    industry: "technology",
    company_size: "1-10" as (typeof SIZES)[number],
    location: "",
    phone: "",
    address: "",
    website_url: "",
    contact_email: "",
    verification_document_url: "",
    logo_url: "" as string | null,
  });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (company) {
      setForm({
        name: company.name,
        tagline: company.tagline,
        description: company.description,
        industry: company.industry,
        company_size: company.company_size,
        location: company.location,
        phone: company.phone ?? "",
        address: company.address ?? "",
        website_url: company.website_url ?? "",
        contact_email: company.contact_email,
        verification_document_url: company.verification_document_url ?? "",
        logo_url: company.logo_url,
      });
    }
  }, [company]);

  if (isLoading) return <LoadingSpinner />;
  if (error || !company) {
    return (
      <div className="container py-10">
        <ErrorState
          message={error instanceof Error ? error.message : t("status.errorGeneric")}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !userId) return;
    setUploadingLogo(true);
    setBanner(null);
    try {
      const publicUrl = await companyService.uploadCompanyLogo(userId, file);
      setForm((prev) => ({ ...prev, logo_url: publicUrl }));
      setBanner({ type: "success", text: t("company.logoUploaded") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await updateCompany.mutateAsync({
        name: form.name,
        tagline: form.tagline,
        description: form.description,
        industry: form.industry,
        company_size: form.company_size,
        location: form.location,
        phone: form.phone,
        address: form.address,
        website_url: form.website_url || null,
        contact_email: form.contact_email,
        logo_url: form.logo_url,
        verification_document_url: form.verification_document_url || null,
      });
      setBanner({ type: "success", text: t("company.profileSaved") });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : t("status.errorGeneric"),
      });
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t("company.eyebrow")}
        title={t("company.profileTitle")}
        description={t("company.profileSubtitle")}
        actions={
          <Badge variant={company.verification_status === "verified" ? "teal" : "warning"}>
            {t(`company.verificationStatus.${company.verification_status}`)}
          </Badge>
        }
      />

      <div className="container max-w-3xl space-y-6 py-8">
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

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="h-4 w-4 text-brand-teal" />
              {t("company.identityCardTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              {/* Logo preview & upload */}
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-brand-surface p-4">
                {form.logo_url ? (
                  <img
                    src={form.logo_url}
                    alt={form.name}
                    className="h-16 w-16 rounded-xl border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-brand-navy text-white">
                    <Building2 className="h-7 w-7" />
                  </div>
                )}
                <div className="space-y-1">
                  <Label htmlFor="company-logo-upload" className="cursor-pointer">
                    <span className="inline-flex items-center gap-2 rounded-lg border border-input bg-white px-3 py-2 text-xs font-semibold text-brand-navy hover:bg-muted">
                      {uploadingLogo ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      {t("company.uploadLogo")}
                    </span>
                  </Label>
                  <input
                    id="company-logo-upload"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => void handleLogoChange(e)}
                    disabled={uploadingLogo}
                  />
                  <p className="text-xs text-brand-muted">{t("company.logoHint")}</p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{t("company.fields.name")} *</Label>
                  <Input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("company.fields.tagline")}</Label>
                  <Input
                    value={form.tagline}
                    onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>{t("company.fields.industry")}</Label>
                  <select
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
                  <Label>{t("company.fields.size")}</Label>
                  <select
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
                  <Label>{t("company.fields.location")}</Label>
                  <Input
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{t("company.fields.contactEmail")}</Label>
                  <Input
                    type="email"
                    value={form.contact_email}
                    onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("company.fields.website")}</Label>
                  <Input
                    type="url"
                    value={form.website_url}
                    onChange={(e) => setForm({ ...form, website_url: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{t("company.fields.phone")}</Label>
                  <Input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+62 21 5550 1234"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("company.fields.address")}</Label>
                  <Input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Jl. Sudirman No. 10, Jakarta"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>{t("company.fields.verificationDoc")}</Label>
                <Input
                  type="url"
                  value={form.verification_document_url}
                  onChange={(e) => setForm({ ...form, verification_document_url: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label>{t("company.fields.description")}</Label>
                <Textarea
                  rows={5}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <Button type="submit" variant="teal" disabled={updateCompany.isPending}>
                {updateCompany.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {t("actions.save")}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
