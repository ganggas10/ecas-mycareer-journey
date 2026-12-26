import { useTranslation } from "react-i18next";
import { Globe, Mail, MapPin, Share2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  ProjectGallery,
  type GalleryProjectItem,
} from "@/components/portfolio/ProjectGallery";
import type { PortfolioSocialLinks } from "@/services/portfolio.service";
import { cn } from "@/lib/utils";

interface PortfolioPreviewProps {
  fullName: string;
  avatarUrl: string | null;
  location: string | null;
  headline: string;
  summary: string;
  contactEmail: string | null;
  social: PortfolioSocialLinks;
  items: GalleryProjectItem[];
}

const TEMPLATE_HERO_STYLES: Record<PortfolioSocialLinks["template"], string> = {
  modern: "from-brand-navy via-brand-navy to-primary",
  developer: "from-slate-900 via-brand-navy to-brand-teal",
  designer: "from-brand-navy via-brand-purple to-primary",
  business: "from-brand-navy via-slate-800 to-brand-navy",
};

export function PortfolioPreview({
  fullName,
  avatarUrl,
  location,
  headline,
  summary,
  contactEmail,
  social,
  items,
}: PortfolioPreviewProps) {
  const { t } = useTranslation();

  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("") || "MC";

  const links = [
    { label: t("portfolio.websiteLabel"), href: social.website },
    { label: t("portfolio.githubLabel"), href: social.github },
    { label: t("portfolio.linkedinLabel"), href: social.linkedin },
    { label: t("portfolio.instagramLabel"), href: social.instagram },
  ].filter((l) => Boolean(l.href && l.href.trim().length > 0));

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-white shadow-card print:border-0 print:shadow-none">
      {/* Header Banner */}
      <div
        className={cn(
          "bg-gradient-to-br px-6 py-8 text-white sm:px-8 sm:py-10",
          TEMPLATE_HERO_STYLES[social.template] ?? TEMPLATE_HERO_STYLES.modern,
        )}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={fullName}
              className="h-20 w-20 shrink-0 rounded-2xl border-2 border-white/30 object-cover shadow-md"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-white/25 bg-white/15 text-2xl font-extrabold text-white">
              {initials}
            </div>
          )}

          <div className="min-w-0 space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-200">
              {t("portfolio.publicEyebrow")}
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{fullName}</h1>
            {headline && <p className="text-sm font-medium text-white/90 sm:text-base">{headline}</p>}
            {location && (
              <p className="inline-flex items-center gap-1.5 text-xs text-white/80">
                <MapPin className="h-3.5 w-3.5" />
                {location}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Body Content */}
      <div className="space-y-8 p-6 sm:p-8">
        {/* Summary */}
        {summary && (
          <section className="space-y-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy">
              {t("portfolio.summaryLabel")}
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-brand-ink">{summary}</p>
          </section>
        )}

        {/* Skills */}
        {social.skills.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy">
              {t("portfolio.publicSkillsTitle")}
            </h2>
            <div className="flex flex-wrap gap-2">
              {social.skills.map((skill) => (
                <Badge key={skill} variant="navy" className="px-3 py-1 text-xs">
                  {skill}
                </Badge>
              ))}
            </div>
          </section>
        )}

        {/* Projects Gallery */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-brand-navy">
            {t("portfolio.publicProjectsTitle")}
          </h2>
          <ProjectGallery items={items} />
        </section>

        {/* Public Contact & External Links */}
        {(contactEmail || links.length > 0) && (
          <section className="space-y-3 border-t border-border pt-6">
            <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-brand-navy">
              <Share2 className="h-4 w-4 text-brand-teal" />
              {t("portfolio.publicContactTitle")}
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-slate-50 px-3.5 py-2 text-xs font-semibold text-brand-ink hover:border-primary hover:text-primary"
                >
                  <Mail className="h-3.5 w-3.5 text-primary" />
                  {contactEmail}
                </a>
              )}
              {links.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-slate-50 px-3.5 py-2 text-xs font-semibold text-brand-ink hover:border-primary hover:text-primary"
                >
                  <Globe className="h-3.5 w-3.5 text-brand-teal" />
                  {link.label}
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}
