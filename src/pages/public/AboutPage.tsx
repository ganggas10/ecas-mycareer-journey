import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, CheckCircle2, Compass, HeartHandshake, ShieldCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AudienceItem {
  title: string;
  desc: string;
}

export default function AboutPage() {
  const { t } = useTranslation();
  const ethicsItems = t("about.ethicsItems", { returnObjects: true }) as string[];
  const audiences = t("about.audiences", { returnObjects: true }) as AudienceItem[];

  return (
    <div>
      <PageHeader
        eyebrow={t("about.eyebrow")}
        title={t("about.title")}
        description={t("about.description")}
        actions={
          <Button variant="teal" asChild>
            <Link to="/register">
              {t("actions.startJourney")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <div className="container space-y-10 py-12">
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
                <Compass className="h-5 w-5" />
              </div>
              <CardTitle className="pt-3 text-xl">{t("about.missionTitle")}</CardTitle>
              <CardDescription className="pt-1 text-sm leading-relaxed">
                {t("about.missionDesc")}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-teal/10 text-brand-teal">
                <HeartHandshake className="h-5 w-5" />
              </div>
              <CardTitle className="pt-3 text-xl">{t("about.approachTitle")}</CardTitle>
              <CardDescription className="pt-1 text-sm leading-relaxed">
                {t("about.approachDesc")}
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Ethics & Transparency */}
        <Card className="border-brand-teal/30 bg-white">
          <CardHeader>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-brand-teal" />
              <CardTitle className="text-xl">{t("about.ethicsTitle")}</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-3 md:grid-cols-2">
              {ethicsItems.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-lg bg-brand-surface p-3.5 text-sm text-brand-ink"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Target Audience */}
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-navy">
            <Users className="h-5 w-5 text-primary" />
            {t("about.audienceTitle")}
          </h2>
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            {audiences.map((aud) => (
              <Card key={aud.title}>
                <CardHeader>
                  <CardTitle className="text-base">{aud.title}</CardTitle>
                  <CardDescription className="pt-1 leading-relaxed">{aud.desc}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
