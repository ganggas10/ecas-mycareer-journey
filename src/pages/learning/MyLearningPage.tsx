import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookOpen } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCoursesCatalog } from "@/hooks/useCourses";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { EmptyState } from "@/components/common/EmptyState";
import { CourseCard } from "@/components/learning/CourseCard";
import { Button } from "@/components/ui/button";

export default function MyLearningPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { data: courses = [], isLoading, error, refetch } = useCoursesCatalog(userId ?? undefined);

  if (isLoading) return <LoadingSpinner />;
  if (error) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : t("status.errorGeneric")}
        onRetry={() => refetch()}
      />
    );
  }

  const enrolledCourses = courses.filter((c) => Boolean(c.enrollment));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("learning.eyebrow")}
        title={t("learning.tabMyLearning")}
        description={t("learning.subtitle")}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/dashboard/learning">{t("learning.browseCoursesCta")}</Link>
          </Button>
        }
      />

      {enrolledCourses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title={t("learning.emptyMyLearningTitle")}
          description={t("learning.emptyMyLearningDesc")}
          action={
            <Button asChild>
              <Link to="/dashboard/learning">{t("learning.browseCoursesCta")}</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {enrolledCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}
