import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowRight,
  Briefcase,
  Compass,
  FolderKanban,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface FeatureItem {
  key: string;
  title: string;
  badge: string;
  desc: string;
  route: string;
}

const ICON_MAP = {
  assessment: Sparkles,
  roadmap: Compass,
  learning: GraduationCap,
  projects: FolderKanban,
  portfolio: UserCheck,
  career: Briefcase,
  community: Users,
  admin: ShieldCheck,
} as const;

export default function FeaturesPage() {
  const { t } = useTranslation();
  const list = t("features.list", { returnObjects: true }) as FeatureItem[];

  return (
    <div>
      <PageHeader
        eyebrow={t("features.eyebrow")}
        title={t("features.title")}
        description={t("features.description")}
        actions={
          <Button variant="teal" asChild>
            <Link to="/register">
              {t("actions.startJourney")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        }
      />

      <div className="container py-12">
        <div className="grid gap-6 md:grid-cols-2">
          {list.map((item) => {
            const Icon = ICON_MAP[item.key as keyof typeof ICON_MAP] || Sparkles;
            return (
              <Card key={item.key} className="flex flex-col justify-between transition hover:shadow-card">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy">
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant="teal">{item.badge}</Badge>
                  </div>
                  <CardTitle className="pt-3 text-lg">{item.title}</CardTitle>
                  <CardDescription className="pt-1 leading-relaxed">{item.desc}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Link
                    to={item.route}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
                  >
                    {t("actions.exploreFeatures")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
