import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, CheckCircle2, Info, Search } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCoursesCatalog, useEnrollCourse } from "@/hooks/useCourses";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { CourseCard } from "@/components/learning/CourseCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function CourseListPage() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data: courses = [], isLoading, error, refetch } = useCoursesCatalog(userId ?? undefined);
  const enrollMutation = useEnrollCourse(userId ?? undefined);

  const [tab, setTab] = useState<"all" | "my">("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(courses.map((c) => c.category))).sort(),
    [courses],
  );

  const enrolledCount = useMemo(
    () => courses.filter((c) => Boolean(c.enrollment)).length,
    [courses],
  );

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const isId = i18n.language === "id";
    return courses.filter((course) => {
      if (tab === "my" && !course.enrollment) return false;
      if (category !== "all" && course.category !== category) return false;
      if (difficulty !== "all" && course.difficulty !== difficulty) return false;
      if (q) {
        const title = (isId ? course.title_id : course.title_en).toLowerCase();
        const desc = (isId ? course.description_id : course.description_en).toLowerCase();
        if (!title.includes(q) && !desc.includes(q)) return false;
      }
      return true;
    });
  }, [courses, tab, category, difficulty, search, i18n.language]);

  const handleEnroll = async (courseId: string) => {
    setToastMsg(null);
    setEnrollingId(courseId);
    try {
      await enrollMutation.mutateAsync(courseId);
      setToastMsg(t("learning.enrollSuccess"));
    } finally {
      setEnrollingId(null);
    }
  };

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("learning.eyebrow")}
        title={t("learning.title")}
        description={t("learning.subtitle")}
      />

      {/* Transparent demo content notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-sm text-brand-navy">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
        <div>
          <p className="font-semibold">{t("learning.demoBannerTitle")}</p>
          <p className="mt-0.5 text-xs text-brand-muted">{t("learning.demoBannerDesc")}</p>
        </div>
      </div>

      {toastMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Tabs + Search & Filters */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={tab === "all" ? "default" : "outline"}
            onClick={() => setTab("all")}
          >
            {t("learning.tabCatalog")} ({courses.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === "my" ? "default" : "outline"}
            onClick={() => setTab("my")}
          >
            {t("learning.tabMyLearning")} ({enrolledCount})
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("learning.searchPlaceholder")}
              className="pl-9"
              aria-label={t("learning.searchPlaceholder")}
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            aria-label={t("learning.allCategories")}
          >
            <option value="all">{t("learning.allCategories")}</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {t(`learning.categories.${cat}`, { defaultValue: cat })}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="h-10 w-full rounded-xl border border-border bg-white px-3 text-sm text-brand-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            aria-label={t("learning.allDifficulties")}
          >
            <option value="all">{t("learning.allDifficulties")}</option>
            <option value="beginner">{t("learning.difficulty.beginner")}</option>
            <option value="intermediate">{t("learning.difficulty.intermediate")}</option>
            <option value="advanced">{t("learning.difficulty.advanced")}</option>
          </select>
        </div>
      </div>

      {/* Courses Grid or Empty State */}
      {filteredCourses.length === 0 ? (
        tab === "my" && enrolledCount === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title={t("learning.emptyMyLearningTitle")}
            description={t("learning.emptyMyLearningDesc")}
            action={
              <Button type="button" onClick={() => setTab("all")}>
                {t("learning.browseCoursesCta")}
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" />}
            title={t("learning.emptyCatalogTitle")}
            description={t("learning.emptyCatalogDesc")}
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setCategory("all");
                  setDifficulty("all");
                }}
              >
                {t("learning.allCategories")}
              </Button>
            }
          />
        )
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              onEnroll={handleEnroll}
              isEnrolling={enrollingId === course.id && enrollMutation.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}
