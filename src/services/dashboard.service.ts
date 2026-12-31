import { getSupabaseClient } from "@/integrations/supabase/client";
import { roadmapService, type UserRoadmapWithMilestones } from "@/services/roadmap.service";
import { notificationService, type NotificationRecord } from "@/services/notification.service";
import type { CareerPathRecord } from "@/types/career";

export interface DashboardSummary {
  profileCompletion: number;
  roadmapProgress: number;
  portfolioCompletion: number;
  certificatesCount: number;
  latestAssessment: {
    attempt_id: string;
    result_summary_id: string;
    result_summary_en: string;
    career_recommendations: string[];
    created_at: string;
  } | null;
  roadmap: UserRoadmapWithMilestones | null;
  careerPaths: CareerPathRecord[];
  enrollments: Array<{
    id: string;
    course_id: string;
    status: string;
    progress_percentage: number;
    course_title_id: string;
    course_title_en: string;
  }>;
  submissions: Array<{
    id: string;
    project_id: string;
    status: string;
    score: number | null;
    project_title_id: string;
    project_title_en: string;
  }>;
  certificates: Array<{
    id: string;
    certificate_number: string;
    issued_at: string;
    course_title_id: string;
    course_title_en: string;
  }>;
  notifications: NotificationRecord[];
  portfolioSlug: string | null;
  portfolioIsPublic: boolean;
}

export const dashboardService = {
  async fetchSummary(userId: string): Promise<DashboardSummary> {
    const client = getSupabaseClient();

    const [profileRes, interestsRes, resultRes, roadmap, careerPaths, notifications] =
      await Promise.all([
        client.from("profiles").select("*").eq("id", userId).maybeSingle(),
        client.from("user_interests").select("interest_name").eq("user_id", userId),
        client
          .from("assessment_results")
          .select("attempt_id, result_summary_id, result_summary_en, career_recommendations, created_at")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        roadmapService.getActiveRoadmap(userId),
        roadmapService.listCareerPaths(),
        notificationService.listUserNotifications(userId),
      ]);

    const [enrollRes, coursesRes, assessmentsRes, subRes, projRes, portfolioRes, certsRes] =
      await Promise.all([
        client.from("enrollments").select("*").eq("user_id", userId).order("enrolled_at", { ascending: false }),
        client.from("courses").select("id, title_id, title_en"),
        client.from("assessments").select("id, title_id, title_en"),
        client.from("project_submissions").select("*").eq("user_id", userId).order("submitted_at", { ascending: false }),
        client.from("projects").select("id, title_id, title_en"),
        client.from("portfolio_profiles").select("*").eq("user_id", userId).maybeSingle(),
        client.from("certificates").select("*").eq("user_id", userId).order("issued_at", { ascending: false }),
      ]);

    const p = profileRes.data;
    const profileChecks = [
      Boolean(p?.full_name),
      Boolean(p?.education_level),
      Boolean(p?.occupation),
      Boolean(p?.location),
      Boolean(p?.career_goal),
      Boolean(p?.onboarding_completed),
      (interestsRes.data?.length ?? 0) > 0,
    ];
    const profileCompletion = Math.round(
      (profileChecks.filter(Boolean).length / profileChecks.length) * 100
    );

    const totalMilestones = roadmap?.milestones.length ?? 0;
    const completedMilestones =
      roadmap?.milestones.filter((m) => m.status === "completed").length ?? 0;
    const roadmapProgress =
      totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

    let portfolioItemsCount = 0;
    if (portfolioRes.data?.id) {
      const { count } = await client
        .from("portfolio_items")
        .select("id", { count: "exact", head: true })
        .eq("portfolio_id", portfolioRes.data.id);
      portfolioItemsCount = count ?? 0;
    }

    const pf = portfolioRes.data;
    const portfolioChecks = [
      Boolean(pf?.headline),
      Boolean(pf?.professional_summary),
      Boolean(pf?.public_slug),
      portfolioItemsCount > 0,
      Boolean(pf?.is_public),
    ];
    const portfolioCompletion = pf
      ? Math.round((portfolioChecks.filter(Boolean).length / portfolioChecks.length) * 100)
      : 0;

    const courseMap = new Map((coursesRes.data ?? []).map((c) => [c.id, c]));
    const assessmentMap = new Map((assessmentsRes.data ?? []).map((a) => [a.id, a]));
    const projectMap = new Map((projRes.data ?? []).map((pr) => [pr.id, pr]));

    return {
      profileCompletion,
      roadmapProgress,
      portfolioCompletion,
      certificatesCount: certsRes.data?.length ?? 0,
      latestAssessment: resultRes.data
        ? {
            attempt_id: resultRes.data.attempt_id,
            result_summary_id: resultRes.data.result_summary_id,
            result_summary_en: resultRes.data.result_summary_en,
            career_recommendations: Array.isArray(resultRes.data.career_recommendations)
              ? resultRes.data.career_recommendations.filter(
                  (x): x is string => typeof x === "string" && !x.startsWith("Course:")
                )
              : [],
            created_at: resultRes.data.created_at,
          }
        : null,
      roadmap,
      careerPaths,
      enrollments: (enrollRes.data ?? []).map((e) => ({
        id: e.id,
        course_id: e.course_id,
        status: e.status,
        progress_percentage: Number(e.progress_percentage),
        course_title_id: courseMap.get(e.course_id)?.title_id ?? "",
        course_title_en: courseMap.get(e.course_id)?.title_en ?? "",
      })),
      submissions: (subRes.data ?? []).map((s) => ({
        id: s.id,
        project_id: s.project_id,
        status: s.status,
        score: s.score !== null ? Number(s.score) : null,
        project_title_id: projectMap.get(s.project_id)?.title_id ?? "",
        project_title_en: projectMap.get(s.project_id)?.title_en ?? "",
      })),
      certificates: (certsRes.data ?? []).map((c) => {
        const fromAsm = c.assessment_id ? assessmentMap.get(c.assessment_id) : undefined;
        const fromCrs = c.course_id ? courseMap.get(c.course_id) : undefined;
        return {
          id: c.id,
          certificate_number: c.certificate_number,
          issued_at: c.issued_at,
          course_title_id: fromAsm?.title_id ?? fromCrs?.title_id ?? "",
          course_title_en: fromAsm?.title_en ?? fromCrs?.title_en ?? "",
        };
      }),
      notifications,
      portfolioSlug: pf?.public_slug ?? null,
      portfolioIsPublic: Boolean(pf?.is_public),
    };
  },
};
