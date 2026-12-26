import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Circle, Clock, Compass, Info, Loader2, RefreshCw } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useCareerPaths,
  useCreateRoadmap,
  useRoadmap,
  useUpdateMilestone,
} from "@/hooks/useRoadmap";
import { useLanguage } from "@/hooks/useLanguage";
import type { MilestoneStatus } from "@/types/career";

export default function RoadmapPage() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [showPicker, setShowPicker] = useState(false);

  const { data: roadmap, isLoading, isError, refetch } = useRoadmap();
  const { data: careerPaths, isLoading: pathsLoading } = useCareerPaths();
  const createRoadmap = useCreateRoadmap();
  const updateMilestone = useUpdateMilestone();

  if (isLoading || pathsLoading) return <LoadingSpinner />;
  if (isError) {
    return (
      <div className="container py-12">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );
  }

  const milestones = roadmap?.milestones ?? [];
  const completedCount = milestones.filter((m) => m.status === "completed").length;
  const progressPct =
    milestones.length > 0 ? Math.round((completedCount / milestones.length) * 100) : 0;

  return (
    <div>
      <PageHeader
        eyebrow={t("roadmap.eyebrow")}
        title={t("roadmap.title")}
        description={t("roadmap.subtitle")}
        actions={
          roadmap && (
            <Button variant="outline" size="sm" onClick={() => setShowPicker((v) => !v)}>
              <RefreshCw className="h-4 w-4" />
              {t("roadmap.switchTrack")}
            </Button>
          )
        }
      />

      <div className="container space-y-6 py-8">
        <div className="flex items-start gap-2.5 rounded-xl border border-brand-blue/20 bg-brand-blue/5 p-4 text-xs text-brand-ink">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
          <p>{t("roadmap.disclaimer")}</p>
        </div>

        {/* Career Path Picker (Initial generation or switch track) */}
        {(!roadmap || showPicker) && (
          <Card>
            <CardHeader>
              <CardTitle>{t("roadmap.chooseTrackTitle")}</CardTitle>
              <CardDescription>{t("roadmap.chooseTrackDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {(careerPaths ?? []).map((path) => (
                <div
                  key={path.id}
                  className="flex flex-col justify-between rounded-xl border border-border bg-brand-surface p-5"
                >
                  <div>
                    <Badge variant="navy">{path.category}</Badge>
                    <h3 className="mt-2.5 text-base font-bold text-brand-navy">
                      {language === "id" ? path.title_id : path.title_en}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                      {language === "id" ? path.description_id : path.description_en}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {path.skill_requirements.map((skill) => (
                        <Badge key={skill} variant="outline">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    variant="teal"
                    size="sm"
                    className="mt-4 w-full"
                    disabled={createRoadmap.isPending}
                    onClick={async () => {
                      await createRoadmap.mutateAsync(path);
                      setShowPicker(false);
                    }}
                  >
                    {createRoadmap.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Compass className="h-4 w-4" />
                    )}
                    {createRoadmap.isPending
                      ? t("roadmap.generating")
                      : t("roadmap.generateButton")}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Active Roadmap Timeline */}
        {roadmap && (
          <>
            <Card>
              <CardContent className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <Badge variant="teal">{t("roadmap.overallProgress")}</Badge>
                    <h2 className="mt-2 text-xl font-extrabold text-brand-navy">{roadmap.title}</h2>
                    <p className="text-xs text-brand-muted">
                      {t("roadmap.completedCount", {
                        done: completedCount,
                        total: milestones.length,
                      })}
                    </p>
                  </div>
                  <p className="text-3xl font-extrabold text-brand-teal">{progressPct}%</p>
                </div>
                <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-brand-teal transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="space-y-3.5">
              {milestones.map((m) => {
                const title = language === "id" ? m.title_id : m.title_en;
                const desc = language === "id" ? m.description_id : m.description_en;

                return (
                  <Card
                    key={m.id}
                    className={
                      m.status === "completed"
                        ? "border-brand-teal/40 bg-brand-teal/5"
                        : m.status === "in_progress"
                          ? "border-primary/40"
                          : ""
                    }
                  >
                    <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 shrink-0">
                          {m.status === "completed" ? (
                            <CheckCircle2 className="h-5 w-5 text-brand-teal" />
                          ) : m.status === "in_progress" ? (
                            <Clock className="h-5 w-5 text-primary" />
                          ) : (
                            <Circle className="h-5 w-5 text-slate-300" />
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="navy">LEVEL {m.level}</Badge>
                            <Badge
                              variant={
                                m.status === "completed"
                                  ? "teal"
                                  : m.status === "in_progress"
                                    ? "default"
                                    : "outline"
                              }
                            >
                              {t(`roadmap.status.${m.status}`)}
                            </Badge>
                          </div>
                          <h3 className="mt-1.5 text-base font-bold text-brand-ink">{title}</h3>
                          <p className="mt-1 text-xs leading-relaxed text-brand-muted">{desc}</p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        <select
                          aria-label={title}
                          value={m.status}
                          disabled={updateMilestone.isPending}
                          onChange={(e) =>
                            void updateMilestone.mutateAsync({
                              milestoneId: m.id,
                              status: e.target.value as MilestoneStatus,
                            })
                          }
                          className="h-9 rounded-lg border border-input bg-white px-3 text-xs font-semibold text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="not_started">{t("roadmap.status.not_started")}</option>
                          <option value="in_progress">{t("roadmap.status.in_progress")}</option>
                          <option value="completed">{t("roadmap.status.completed")}</option>
                        </select>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
