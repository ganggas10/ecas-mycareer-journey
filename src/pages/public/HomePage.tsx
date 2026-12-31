import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderKanban,
  Globe,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PricingCardsSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useSubscriptionPlans } from "@/hooks/useSubscriptionPlans";
import { useLanguage } from "@/hooks/useLanguage";
import { formatCurrency, cn } from "@/lib/utils";
import { isSupabaseConfigured } from "@/integrations/supabase/client";

interface LevelItem {
  code: string;
  title: string;
  desc: string;
}

interface TrackItem {
  title: string;
  category: string;
  desc: string;
}

interface FaqItem {
  q: string;
  a: string;
}

export default function HomePage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { data: plans, isLoading: plansLoading, isError: plansError, refetch } = useSubscriptionPlans();
  const [selectedLevel, setSelectedLevel] = useState(0);

  const levels = t("home.levels", { returnObjects: true }) as LevelItem[];
  const tracks = t("home.tracks", { returnObjects: true }) as TrackItem[];
  const faqs = t("home.faqs", { returnObjects: true }) as FaqItem[];

  const activeLevel = levels[selectedLevel] ?? levels[0];

  const benefits = [
    {
      icon: Sparkles,
      title: t("home.benefits.clarityTitle"),
      desc: t("home.benefits.clarityDesc"),
      accent: "bg-brand-blue/10 text-brand-blue",
    },
    {
      icon: Compass,
      title: t("home.benefits.roadmapTitle"),
      desc: t("home.benefits.roadmapDesc"),
      accent: "bg-brand-navy/10 text-brand-navy",
    },
    {
      icon: FolderKanban,
      title: t("home.benefits.practiceTitle"),
      desc: t("home.benefits.practiceDesc"),
      accent: "bg-brand-teal/10 text-brand-teal",
    },
    {
      icon: ShieldCheck,
      title: t("home.benefits.privacyTitle"),
      desc: t("home.benefits.privacyDesc"),
      accent: "bg-brand-purple/10 text-brand-purple",
    },
  ];

  const portfolioExamples = [
    {
      initials: "AP",
      name: "Andi Pratama",
      slug: "/portfolio/andi-pratama",
      role: language === "id" ? "Junior Frontend Builder" : "Junior Frontend Builder",
      skills: ["HTML5", "Tailwind CSS", "Responsive UI"],
      project:
        language === "id"
          ? "[Simulasi] Halaman Landing UMKM Kopi Lokal"
          : "[Simulation] Local Coffee Shop Landing Page",
      accent: "from-brand-navy to-brand-teal",
    },
    {
      initials: "BL",
      name: "Bunga Lestari",
      slug: "/portfolio/bunga-lestari",
      role: language === "id" ? "Desainer Visual & Konten Digital" : "Digital Visual & Brand Designer",
      skills: ["Typography", "Brand Kit", "Social Campaign"],
      project:
        language === "id"
          ? "[Simulasi] Paket Identitas Visual Merek Pemula"
          : "[Simulation] Starter Brand Identity Kit",
      accent: "from-brand-navy to-brand-purple",
    },
  ];

  const locale = language === "id" ? "id-ID" : "en-US";

  return (
    <div className="overflow-x-hidden">
      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-br from-brand-navy via-[#143361] to-[#0F2747] text-white">
        <div className="container grid items-center gap-12 py-16 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6">
            <Badge className="border-white/20 bg-white/10 text-teal-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t("hero.badge")}</span>
            </Badge>

            <h1 className="mt-5 text-[clamp(1.85rem,5vw,3.15rem)] font-extrabold leading-tight tracking-tight">
              {t("hero.title")}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {t("hero.subtitle")}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="teal" size="lg" asChild>
                <Link to="/register">
                  {t("hero.primaryCta")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                asChild
              >
                <Link to="/features">{t("hero.secondaryCta")}</Link>
              </Button>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-2.5 border-t border-white/15 pt-5 sm:mt-10 sm:gap-4 sm:pt-6">
              <div className="min-w-0">
                <p className="text-base font-extrabold text-teal-300 sm:text-2xl">
                  {t("hero.statLevels")}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-300 sm:text-xs">
                  {t("hero.statLevelsLabel")}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-base font-extrabold text-white sm:text-2xl">
                  {t("hero.statAssessments")}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-300 sm:text-xs">
                  {t("hero.statAssessmentsLabel")}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-base font-extrabold text-purple-300 sm:text-2xl">
                  {t("hero.statCourses")}
                </p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-300 sm:text-xs">
                  {t("hero.statCoursesLabel")}
                </p>
              </div>
            </div>
          </div>

          {/* Product Preview Illustration */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
                <div className="flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4 text-teal-300" />
                  <span className="text-sm font-bold text-white">{t("hero.mockupTitle")}</span>
                </div>
                <Badge className="border-teal-300/30 bg-teal-400/20 text-teal-200">
                  {t("hero.mockupBadge")}
                </Badge>
              </div>

              <div className="mt-4 space-y-3.5">
                <div className="rounded-xl border border-white/15 bg-brand-navy/70 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                    {t("hero.mockupLevelLabel")}
                  </p>
                  <p className="mt-1 text-base font-bold text-white">{t("hero.mockupLevelValue")}</p>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-300">
                    <span>{t("hero.mockupProgress")}</span>
                    <span className="font-semibold text-teal-300">38%</span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                    <div className="h-full w-[38%] rounded-full bg-brand-teal" />
                  </div>
                  <p className="mt-2.5 text-xs text-slate-300">{t("hero.mockupNextTask")}</p>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/15 bg-brand-navy/70 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-purple-300">
                      {t("hero.mockupAssessmentLabel")}
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-white">
                      {t("hero.mockupAssessmentValue")}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/15 bg-brand-navy/70 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-300">
                      {t("hero.mockupPortfolioLabel")}
                    </p>
                    <p className="mt-1.5 text-sm font-bold text-white">
                      {t("hero.mockupPortfolioValue")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURE CARDS */}
      <section className="container py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-teal">
            {t("home.benefitsEyebrow")}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">
            {t("home.benefitsTitle")}
          </h2>
          <p className="mt-3 text-sm text-brand-muted sm:text-base">{t("home.benefitsSubtitle")}</p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="transition-all hover:-translate-y-0.5 hover:shadow-card">
                <CardHeader>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="pt-3 text-base">{item.title}</CardTitle>
                  <CardDescription className="pt-1 leading-relaxed">{item.desc}</CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE JOURNEY TIMELINE (LEVEL 0 - LEVEL 7) */}
      <section id="journey" className="border-y border-border bg-white py-16">
        <div className="container">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-teal">
                {t("home.journeyEyebrow")}
              </p>
              <h2 className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">
                {t("home.journeyTitle")}
              </h2>
              <p className="mt-2 text-sm text-brand-muted">{t("home.journeyInteractiveHint")}</p>
            </div>
            <Button variant="outline" asChild>
              <Link to="/features">
                {t("hero.secondaryCta")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {/* Interactive Stepper Bar */}
          <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
            {levels.map((lvl, idx) => {
              const isSelected = idx === selectedLevel;
              return (
                <button
                  key={lvl.code}
                  type="button"
                  onClick={() => setSelectedLevel(idx)}
                  className={cn(
                    "rounded-xl border p-3 text-left transition-all",
                    isSelected
                      ? "border-brand-teal bg-brand-navy text-white shadow-soft"
                      : "border-border bg-brand-surface text-brand-ink hover:border-brand-teal/50 hover:bg-white",
                  )}
                >
                  <span
                    className={cn(
                      "text-[10px] font-extrabold uppercase tracking-wider",
                      isSelected ? "text-teal-300" : "text-brand-teal",
                    )}
                  >
                    {lvl.code}
                  </span>
                  <p className="mt-1 line-clamp-2 text-xs font-bold leading-snug">{lvl.title}</p>
                </button>
              );
            })}
          </div>

          {/* Selected Level Detail Panel */}
          {activeLevel && (
            <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-brand-teal/25 bg-gradient-to-r from-brand-surface to-white p-6 shadow-soft sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <Badge variant="teal">{activeLevel.code}</Badge>
                <h3 className="text-lg font-extrabold text-brand-navy">{activeLevel.title}</h3>
                <p className="max-w-2xl text-sm text-brand-muted">{activeLevel.desc}</p>
              </div>
              <Button variant="navy" size="sm" asChild className="shrink-0">
                <Link to="/register">
                  {t("hero.primaryCta")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* ASSESSMENT PREVIEW */}
      <section className="container py-16">
        <div className="grid items-center gap-8 rounded-2xl border border-border bg-white p-6 shadow-soft sm:p-10 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-6">
            <Badge variant="teal">{t("home.assessmentPreviewBadge")}</Badge>
            <h2 className="text-2xl font-extrabold text-brand-navy sm:text-3xl">
              {t("home.assessmentPreviewTitle")}
            </h2>
            <p className="text-sm leading-relaxed text-brand-muted sm:text-base">
              {t("home.assessmentPreviewDesc")}
            </p>
            <Button variant="navy" asChild>
              <Link to="/register">
                {t("hero.primaryCta")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-brand-surface p-5 lg:col-span-6">
            {[
              { label: language === "id" ? "Eksekusi & Konsistensi" : "Execution & Consistency", score: 85, color: "bg-brand-teal" },
              { label: language === "id" ? "Literasi Digital & Keamanan" : "Digital Literacy & Safety", score: 78, color: "bg-primary" },
              { label: language === "id" ? "Kreativitas & Pemecahan Masalah" : "Creativity & Problem Solving", score: 72, color: "bg-brand-purple" },
              { label: language === "id" ? "Kolaborasi & Komunikasi" : "Collaboration & Communication", score: 68, color: "bg-brand-navy" },
            ].map((dim) => (
              <div key={dim.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-semibold text-brand-ink">
                  <span>{dim.label}</span>
                  <span>{dim.score}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className={`h-full rounded-full ${dim.color}`} style={{ width: `${dim.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* LEARNING CATEGORIES */}
      <section id="learning" className="border-y border-border bg-white py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-teal">
              {t("home.tracksEyebrow")}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">
              {t("home.tracksTitle")}
            </h2>
            <p className="mt-2 text-sm text-brand-muted sm:text-base">{t("home.tracksSubtitle")}</p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tracks.map((track) => (
              <Card key={track.title} className="flex flex-col justify-between transition hover:-translate-y-0.5 hover:shadow-card">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="teal">{track.category}</Badge>
                    <GraduationCap className="h-4 w-4 text-brand-muted" />
                  </div>
                  <CardTitle className="pt-3 text-base">{track.title}</CardTitle>
                  <CardDescription className="pt-1 leading-relaxed">{track.desc}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* PORTFOLIO EXAMPLES */}
      <section className="container py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-teal">
            {t("home.portfolioExamplesEyebrow")}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">
            {t("home.portfolioExamplesTitle")}
          </h2>
          <p className="mt-2 text-sm text-brand-muted">{t("home.portfolioExamplesSubtitle")}</p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {portfolioExamples.map((ex) => (
            <Card key={ex.slug} className="overflow-hidden transition hover:shadow-card">
              <div className={`bg-gradient-to-r ${ex.accent} p-5 text-white`}>
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-base font-extrabold">
                    {ex.initials}
                  </div>
                  <div>
                    <p className="font-bold">{ex.name}</p>
                    <p className="text-xs text-white/85">{ex.role}</p>
                  </div>
                </div>
              </div>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center gap-1.5 text-xs font-mono text-brand-teal">
                  <Globe className="h-3.5 w-3.5" />
                  <span>mycareerjourney.com{ex.slug}</span>
                </div>
                <div className="rounded-lg border border-border bg-brand-surface p-3 text-xs font-semibold text-brand-ink">
                  {ex.project}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ex.skills.map((s) => (
                    <Badge key={s} variant="outline">
                      {s}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="mt-4 text-center text-xs text-brand-muted">
          {t("home.portfolioExamplesDisclaimer")}
        </p>
      </section>

      {/* CAREER OPPORTUNITIES & MENTOR INTRODUCTION */}
      <section id="career" className="bg-brand-navy py-16 text-white">
        <div className="container grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/15 bg-white/5 p-7 backdrop-blur">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal/25 text-teal-200">
              <Briefcase className="h-5 w-5" />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-teal-300">
              {t("home.careerSectionEyebrow")}
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">
              {t("home.careerSectionTitle")}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              {t("home.careerSectionDesc")}
            </p>
            <Button variant="teal" size="sm" asChild className="mt-5">
              <Link to="/register">
                {t("dashboard.openCareerCenter")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/5 p-7 backdrop-blur">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-400/25 text-purple-200">
              <Users className="h-5 w-5" />
            </div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-purple-300">
              {t("home.mentorEyebrow")}
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold text-white sm:text-2xl">
              {t("home.mentorTitle")}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
              {t("home.mentorDesc")}
            </p>
            <Badge className="mt-5 border-white/20 bg-white/10 text-teal-200">
              {t("home.mentorBadge")}
            </Badge>
          </div>
        </div>
      </section>

      {/* LIVE PRICING CARDS FROM SUPABASE */}
      <section className="border-b border-border bg-white py-16">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-teal">
              {t("home.pricingEyebrow")}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">
              {t("home.pricingTitle")}
            </h2>
            <p className="mt-2 text-sm text-brand-muted">{t("home.pricingSubtitle")}</p>
          </div>

          <div className="mt-10">
            {!isSupabaseConfigured ? (
              <EmptyState
                title={t("status.supabaseNotConfiguredTitle")}
                description={t("status.supabaseNotConfiguredDesc")}
              />
            ) : plansLoading ? (
              <PricingCardsSkeleton />
            ) : plansError ? (
              <ErrorState message={t("pricing.loadError")} onRetry={() => void refetch()} />
            ) : !plans || plans.length === 0 ? (
              <EmptyState
                title={t("pricing.emptyPlansTitle")}
                description={t("pricing.emptyPlansDesc")}
              />
            ) : (
              <div className="grid gap-6 lg:grid-cols-3">
                {plans.map((plan) => {
                  const isPopular = plan.name.toLowerCase() === "pro";
                  return (
                    <Card
                      key={plan.id}
                      className={
                        isPopular
                          ? "flex flex-col justify-between border-2 border-primary shadow-card"
                          : "flex flex-col justify-between"
                      }
                    >
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-xl">{plan.name}</CardTitle>
                          {isPopular && <Badge variant="default">{t("pricing.popular")}</Badge>}
                        </div>
                        <p className="pt-4 text-3xl font-extrabold text-brand-navy">
                          {formatCurrency(plan.price_monthly, plan.currency, locale)}
                          <span className="text-sm font-medium text-brand-muted">
                            {t("pricing.perMonth")}
                          </span>
                        </p>
                      </CardHeader>
                      <CardContent className="flex flex-1 flex-col justify-between">
                        <ul className="space-y-2.5 text-sm text-brand-ink">
                          {plan.features.map((feat) => (
                            <li key={feat} className="flex items-start gap-2">
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                        <Button
                          variant={isPopular ? "default" : "navy"}
                          className="mt-6 w-full"
                          asChild
                        >
                          <Link to="/pricing">{t("actions.viewPricing")}</Link>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="container max-w-4xl py-16">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-teal">
            {t("home.faqEyebrow")}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold text-brand-navy sm:text-3xl">
            {t("home.faqTitle")}
          </h2>
        </div>

        <div className="mt-8 space-y-3">
          {faqs.map((item) => (
            <details
              key={item.q}
              className="group rounded-xl border border-border bg-white p-5 shadow-soft"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-brand-ink sm:text-base">
                <span className="flex items-center gap-2.5">
                  <HelpCircle className="h-4 w-4 shrink-0 text-brand-teal" />
                  {item.q}
                </span>
                <span className="text-lg font-semibold text-brand-teal transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 pl-6 text-sm leading-relaxed text-brand-muted">{item.a}</p>
            </details>
          ))}
        </div>

        {/* FINAL CTA */}
        <div className="mt-14 rounded-2xl bg-gradient-to-r from-brand-navy to-brand-blue p-8 text-center text-white shadow-card sm:p-10">
          <h2 className="text-2xl font-extrabold sm:text-3xl">{t("home.ctaTitle")}</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-200">{t("home.ctaSubtitle")}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Button variant="teal" size="lg" asChild>
              <Link to="/register">
                {t("hero.primaryCta")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              asChild
            >
              <Link to="/contact">{t("actions.contactUs")}</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
