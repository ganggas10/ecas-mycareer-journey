import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Compass,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { useSubscriptionPlans } from "@/hooks/useSubscriptionPlans";
import { useLanguage } from "@/hooks/useLanguage";
import { formatCurrency } from "@/lib/utils";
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

  const levels = t("home.levels", { returnObjects: true }) as LevelItem[];
  const tracks = t("home.tracks", { returnObjects: true }) as TrackItem[];
  const faqs = t("home.faqs", { returnObjects: true }) as FaqItem[];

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

  const locale = language === "id" ? "id-ID" : "en-US";

  return (
    <div className="overflow-x-hidden">
      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-br from-brand-navy via-[#143361] to-[#102648] text-white">
        <div className="container grid items-center gap-12 py-16 lg:grid-cols-12 lg:py-24">
          <div className="lg:col-span-6">
            <Badge className="border-white/20 bg-white/10 text-teal-200">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t("hero.badge")}</span>
            </Badge>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              {t("hero.title")}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {t("hero.subtitle")}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="teal" size="lg" asChild>
                <Link to="/register">
                  {t("actions.startJourney")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
                asChild
              >
                <a href="#journey">{t("actions.exploreFeatures")}</a>
              </Button>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
              <div>
                <p className="text-xl font-extrabold text-teal-300 sm:text-2xl">
                  {t("hero.statLevels")}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">{t("hero.statLevelsLabel")}</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-white sm:text-2xl">
                  {t("hero.statAssessments")}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">{t("hero.statAssessmentsLabel")}</p>
              </div>
              <div>
                <p className="text-xl font-extrabold text-purple-300 sm:text-2xl">
                  {t("hero.statCourses")}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">{t("hero.statCoursesLabel")}</p>
              </div>
            </div>
          </div>

          {/* Product Preview Mockup Card */}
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

      {/* PLATFORM BENEFITS */}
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
              <Card key={item.title} className="transition-shadow hover:shadow-card">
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

      {/* 8-LEVEL USER JOURNEY */}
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
              <p className="mt-2 text-sm text-brand-muted sm:text-base">{t("home.journeySubtitle")}</p>
            </div>
            <Button variant="outline" asChild>
              <Link to="/features">
                {t("nav.features")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {levels.map((lvl) => (
              <div
                key={lvl.code}
                className="rounded-xl border border-border bg-brand-surface p-5 transition hover:border-brand-teal/50 hover:bg-white hover:shadow-soft"
              >
                <Badge variant="navy">{lvl.code}</Badge>
                <h3 className="mt-3 text-sm font-bold text-brand-ink">{lvl.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-brand-muted">{lvl.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED LEARNING TRACKS */}
      <section className="container py-16">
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
            <Card key={track.title} className="flex flex-col justify-between transition hover:shadow-card">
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
      </section>

      {/* 3 ECOSYSTEM PILLARS */}
      <section className="bg-brand-navy py-16 text-white">
        <div className="container">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-teal-300">
              {t("home.pillarsEyebrow")}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{t("home.pillarsTitle")}</h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {[
              {
                icon: Sparkles,
                title: t("home.pillarAssessmentTitle"),
                desc: t("home.pillarAssessmentDesc"),
              },
              {
                icon: UserCheck,
                title: t("home.pillarPortfolioTitle"),
                desc: t("home.pillarPortfolioDesc"),
              },
              {
                icon: Briefcase,
                title: t("home.pillarCareerTitle"),
                desc: t("home.pillarCareerDesc"),
              },
            ].map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.title}
                  className="rounded-xl border border-white/15 bg-white/5 p-6 backdrop-blur"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-teal/25 text-teal-200">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-white">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* LIVE PRICING PREVIEW FROM SUPABASE */}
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
              <LoadingSpinner />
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
                {t("actions.startJourney")}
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
