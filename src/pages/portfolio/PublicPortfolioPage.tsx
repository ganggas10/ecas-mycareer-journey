import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Check, Copy, Lock, Printer } from "lucide-react";
import { usePublicPortfolio } from "@/hooks/usePortfolio";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { PortfolioPreview } from "@/components/portfolio/PortfolioPreview";
import { Button } from "@/components/ui/button";

export default function PublicPortfolioPage() {
  const { username } = useParams<{ username: string }>();
  const { t } = useTranslation();
  const { data, isLoading, error, refetch } = usePublicPortfolio(username);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  if (isLoading) {
    return (
      <div className="container py-16">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-16">
        <ErrorState
          message={error instanceof Error ? error.message : t("status.errorGeneric")}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container max-w-2xl py-20">
        <EmptyState
          icon={<Lock className="h-6 w-6" />}
          title={t("portfolio.publicNotFoundTitle")}
          description={t("portfolio.publicNotFoundDesc")}
          action={
            <Button asChild variant="outline">
              <Link to="/">
                <ArrowLeft className="h-4 w-4" />
                {t("portfolio.backToHome")}
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container max-w-4xl space-y-5 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-muted hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("portfolio.backToHome")}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={handleCopy}>
            {copied ? (
              <>
                <Check className="h-4 w-4 text-brand-teal" />
                {t("portfolio.linkCopied")}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                {t("portfolio.copyLinkButton")}
              </>
            )}
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            {t("portfolio.printPdfButton")}
          </Button>
        </div>
      </div>

      <PortfolioPreview
        fullName={data.profile.full_name}
        avatarUrl={data.profile.avatar_url}
        location={data.profile.location}
        headline={data.profile.headline}
        summary={data.profile.professional_summary}
        contactEmail={data.profile.contact_email}
        social={data.social}
        items={data.items}
        certificates={data.certificates}
      />
    </div>
  );
}
