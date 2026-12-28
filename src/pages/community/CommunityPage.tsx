import { useTranslation } from "react-i18next";
import { CheckCircle2, Clock, ShieldCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

interface GroupPreview {
  name: string;
  desc: string;
}

export default function CommunityPage() {
  const { t } = useTranslation();
  const { profile, email } = useAuth();
  const memberName = profile?.full_name || email?.split("@")[0] || "Member";
  const rules = t("community.rules", { returnObjects: true }) as string[];
  const groups = t("community.groups", { returnObjects: true }) as GroupPreview[];

  return (
    <div>
      <PageHeader
        eyebrow={t("community.eyebrow")}
        title={t("community.title")}
        description={t("community.subtitle")}
      />

      <div className="container space-y-6 py-8">
        {/* Member Identity Strip */}
        <Card>
          <CardContent className="flex items-center gap-3.5 p-4">
            <ProfileAvatar src={profile?.avatar_url} name={memberName} size="md" ring />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-brand-ink">{memberName}</p>
              <p className="truncate text-xs text-brand-muted">
                {profile?.occupation || t("community.eyebrow")}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-brand-teal" />
                {t("community.introTitle")}
              </CardTitle>
              <CardDescription className="pt-1 text-sm leading-relaxed">
                {t("community.introDesc")}
              </CardDescription>
            </CardHeader>
          </Card>

          <Card className="border-dashed border-brand-purple/40 bg-brand-purple/5">
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base text-brand-navy">
                  <Clock className="h-4 w-4 text-brand-purple" />
                  {t("community.mentorshipTitle")}
                </CardTitle>
                <Badge variant="purple">{t("actions.comingSoon")}</Badge>
              </div>
              <CardDescription className="pt-1 text-sm leading-relaxed text-brand-ink">
                {t("community.mentorshipDesc")}
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Community Guidelines */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-brand-navy" />
              {t("community.rulesTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm text-brand-ink">
              {rules.map((r) => (
                <li key={r} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        {/* Interest-Based Learning Groups Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("community.groupsTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {groups.map((g) => (
              <div key={g.name} className="rounded-xl border border-border bg-brand-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-brand-navy">{g.name}</h3>
                  <Badge variant="outline">{t("actions.comingSoon")}</Badge>
                </div>
                <p className="mt-1 text-xs text-brand-muted">{g.desc}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
