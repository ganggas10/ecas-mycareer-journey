import { getSupabaseClient } from "@/integrations/supabase/client";
import { rewardService } from "@/services/reward.service";
import type { Database } from "@/integrations/supabase/types";

export type CourseRow = Database["public"]["Tables"]["courses"]["Row"];
export type CourseModuleRow = Database["public"]["Tables"]["course_modules"]["Row"];
export type LessonRow = Database["public"]["Tables"]["lessons"]["Row"];
export type EnrollmentRow = Database["public"]["Tables"]["enrollments"]["Row"];
export type LessonProgressRow = Database["public"]["Tables"]["lesson_progress"]["Row"];
export type CertificateRow = Database["public"]["Tables"]["certificates"]["Row"];

export interface ModuleWithLessons extends CourseModuleRow {
  lessons: LessonRow[];
}

export interface LinkedCourseAssessment {
  id: string;
  title_id: string;
  title_en: string;
  passing_score: number;
}

export interface CourseCatalogItem extends CourseRow {
  totalLessons: number;
  completedLessons: number;
  totalDurationMinutes: number;
  enrollment: EnrollmentRow | null;
  progressPercentage: number;
  nextLessonId: string | null;
  linkedAssessment: LinkedCourseAssessment | null;
  courseAssessmentPassed: boolean;
  bestAssessmentScore: number | null;
  hasCertificate: boolean;
}

export interface CourseDetailData {
  course: CourseRow;
  modules: ModuleWithLessons[];
  orderedLessons: LessonRow[];
  enrollment: EnrollmentRow | null;
  completedLessonIds: string[];
  progressPercentage: number;
  nextLessonId: string | null;
  certificate: CertificateRow | null;
  linkedAssessment: LinkedCourseAssessment | null;
  courseAssessmentPassed: boolean;
  bestAssessmentScore: number | null;
}

export interface LessonContextData {
  lesson: LessonRow;
  module: CourseModuleRow;
  courseDetail: CourseDetailData;
  prevLesson: LessonRow | null;
  nextLesson: LessonRow | null;
  isCompleted: boolean;
}

export const courseService = {
  async listCoursesWithProgress(userId: string): Promise<CourseCatalogItem[]> {
    const supabase = getSupabaseClient();
    const { data: coursesData, error: coursesError } = await supabase
      .from("courses")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: true });

    if (coursesError) throw coursesError;
    const courses = (coursesData ?? []) as CourseRow[];
    if (courses.length === 0) return [];

    const courseIds = courses.map((c) => c.id);

    const [modulesRes, enrollmentsRes, progressRes, linkedAssessmentsRes, attemptsRes, certsRes] =
      await Promise.all([
        supabase
          .from("course_modules")
          .select("*")
          .in("course_id", courseIds)
          .order("display_order", { ascending: true }),
        supabase.from("enrollments").select("*").eq("user_id", userId),
        supabase.from("lesson_progress").select("*").eq("user_id", userId).eq("completed", true),
        supabase
          .from("assessments")
          .select("id, course_id, title_id, title_en, passing_score")
          .eq("assessment_type", "course")
          .eq("is_published", true)
          .in("course_id", courseIds),
        supabase
          .from("assessment_attempts")
          .select("assessment_id, total_score, is_passed, status")
          .eq("user_id", userId)
          .eq("status", "completed"),
        supabase
          .from("certificates")
          .select("course_id, status")
          .eq("user_id", userId)
          .in("course_id", courseIds),
      ]);

    if (modulesRes.error) throw modulesRes.error;
    if (enrollmentsRes.error) throw enrollmentsRes.error;
    if (progressRes.error) throw progressRes.error;

    const linkedAssessmentByCourse = new Map<string, LinkedCourseAssessment>();
    for (const a of linkedAssessmentsRes.data ?? []) {
      if (a.course_id) {
        linkedAssessmentByCourse.set(a.course_id, {
          id: a.id,
          title_id: a.title_id,
          title_en: a.title_en,
          passing_score: Number(a.passing_score ?? 75),
        });
      }
    }

    const bestScoreByAssessment = new Map<string, number>();
    const passedAssessmentIds = new Set<string>();
    for (const att of attemptsRes.data ?? []) {
      const score = Number(att.total_score ?? 0);
      const prev = bestScoreByAssessment.get(att.assessment_id) ?? -1;
      if (score > prev) bestScoreByAssessment.set(att.assessment_id, score);
      if (att.is_passed) passedAssessmentIds.add(att.assessment_id);
    }

    const certifiedCourseIds = new Set(
      (certsRes.data ?? [])
        .filter((c) => c.course_id && c.status !== "revoked")
        .map((c) => c.course_id as string),
    );

    const modules = (modulesRes.data ?? []) as CourseModuleRow[];
    const moduleIds = modules.map((m) => m.id);

    let lessons: LessonRow[] = [];
    if (moduleIds.length > 0) {
      const { data: lessonsData, error: lessonsError } = await supabase
        .from("lessons")
        .select("*")
        .in("module_id", moduleIds)
        .order("display_order", { ascending: true });
      if (lessonsError) throw lessonsError;
      lessons = (lessonsData ?? []) as LessonRow[];
    }

    const enrollmentByCourse = new Map<string, EnrollmentRow>(
      ((enrollmentsRes.data ?? []) as EnrollmentRow[]).map((e) => [e.course_id, e]),
    );
    const completedSet = new Set(
      ((progressRes.data ?? []) as LessonProgressRow[]).map((p) => p.lesson_id),
    );

    const lessonsByModule = new Map<string, LessonRow[]>();
    for (const lesson of lessons) {
      const list = lessonsByModule.get(lesson.module_id) ?? [];
      list.push(lesson);
      lessonsByModule.set(lesson.module_id, list);
    }

    const modulesByCourse = new Map<string, CourseModuleRow[]>();
    for (const mod of modules) {
      const list = modulesByCourse.get(mod.course_id) ?? [];
      list.push(mod);
      modulesByCourse.set(mod.course_id, list);
    }

    return courses.map((course) => {
      const courseModules = modulesByCourse.get(course.id) ?? [];
      const orderedLessons = courseModules.flatMap((m) => lessonsByModule.get(m.id) ?? []);
      const totalLessons = orderedLessons.length;
      const completedLessons = orderedLessons.filter((l) => completedSet.has(l.id)).length;
      const totalDurationMinutes = orderedLessons.reduce((sum, l) => sum + (l.duration_minutes || 0), 0);
      const enrollment = enrollmentByCourse.get(course.id) ?? null;

      const computedProgress =
        totalLessons > 0
          ? Math.round((completedLessons / totalLessons) * 100)
          : Math.round(Number(enrollment?.progress_percentage ?? 0));

      const firstIncomplete = orderedLessons.find((l) => !completedSet.has(l.id));
      const nextLessonId = firstIncomplete?.id ?? orderedLessons[0]?.id ?? null;
      const linkedAssessment = linkedAssessmentByCourse.get(course.id) ?? null;
      const bestAssessmentScore = linkedAssessment
        ? (bestScoreByAssessment.get(linkedAssessment.id) ?? null)
        : null;
      const courseAssessmentPassed = Boolean(
        linkedAssessment &&
          (passedAssessmentIds.has(linkedAssessment.id) ||
            (bestAssessmentScore !== null &&
              bestAssessmentScore >= linkedAssessment.passing_score)),
      );
      const hasCertificate = certifiedCourseIds.has(course.id);

      return {
        ...course,
        totalLessons,
        completedLessons,
        totalDurationMinutes,
        enrollment,
        progressPercentage: enrollment ? computedProgress : 0,
        nextLessonId,
        linkedAssessment,
        courseAssessmentPassed,
        bestAssessmentScore,
        hasCertificate,
      };
    });
  },

  async getCourseDetail(courseId: string, userId: string): Promise<CourseDetailData | null> {
    const supabase = getSupabaseClient();
    const { data: courseData, error: courseError } = await supabase
      .from("courses")
      .select("*")
      .eq("id", courseId)
      .maybeSingle();

    if (courseError) throw courseError;
    if (!courseData) return null;
    const course = courseData as CourseRow;

    const [modulesRes, enrollmentRes, certRes, linkedAsmRes] = await Promise.all([
      supabase
        .from("course_modules")
        .select("*")
        .eq("course_id", courseId)
        .order("display_order", { ascending: true }),
      supabase
        .from("enrollments")
        .select("*")
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .maybeSingle(),
      supabase
        .from("certificates")
        .select("*")
        .eq("user_id", userId)
        .eq("course_id", courseId)
        .maybeSingle(),
      supabase
        .from("assessments")
        .select("id, title_id, title_en, passing_score")
        .eq("assessment_type", "course")
        .eq("course_id", courseId)
        .eq("is_published", true)
        .maybeSingle(),
    ]);

    if (modulesRes.error) throw modulesRes.error;
    if (enrollmentRes.error) throw enrollmentRes.error;
    if (certRes.error) throw certRes.error;

    const linkedAssessment: LinkedCourseAssessment | null = linkedAsmRes.data
      ? {
          id: linkedAsmRes.data.id,
          title_id: linkedAsmRes.data.title_id,
          title_en: linkedAsmRes.data.title_en,
          passing_score: Number(linkedAsmRes.data.passing_score ?? 75),
        }
      : null;

    let bestAssessmentScore: number | null = null;
    let courseAssessmentPassed = false;
    if (linkedAssessment) {
      const { data: attRows } = await supabase
        .from("assessment_attempts")
        .select("total_score, is_passed")
        .eq("user_id", userId)
        .eq("assessment_id", linkedAssessment.id)
        .eq("status", "completed");
      for (const att of attRows ?? []) {
        const sc = Number(att.total_score ?? 0);
        if (bestAssessmentScore === null || sc > bestAssessmentScore) {
          bestAssessmentScore = sc;
        }
        if (att.is_passed || sc >= linkedAssessment.passing_score) {
          courseAssessmentPassed = true;
        }
      }
    }

    const rawModules = (modulesRes.data ?? []) as CourseModuleRow[];
    const moduleIds = rawModules.map((m) => m.id);

    let lessons: LessonRow[] = [];
    if (moduleIds.length > 0) {
      const { data: lessonsData, error: lessonsError } = await supabase
        .from("lessons")
        .select("*")
        .in("module_id", moduleIds)
        .order("display_order", { ascending: true });
      if (lessonsError) throw lessonsError;
      lessons = (lessonsData ?? []) as LessonRow[];
    }

    const lessonIds = lessons.map((l) => l.id);
    let completedLessonIds: string[] = [];
    if (lessonIds.length > 0) {
      const { data: progressData, error: progressError } = await supabase
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", userId)
        .eq("completed", true)
        .in("lesson_id", lessonIds);
      if (progressError) throw progressError;
      completedLessonIds = (progressData ?? []).map((p) => p.lesson_id);
    }

    const lessonsByModule = new Map<string, LessonRow[]>();
    for (const lesson of lessons) {
      const arr = lessonsByModule.get(lesson.module_id) ?? [];
      arr.push(lesson);
      lessonsByModule.set(lesson.module_id, arr);
    }

    const modules: ModuleWithLessons[] = rawModules.map((mod) => ({
      ...mod,
      lessons: lessonsByModule.get(mod.id) ?? [],
    }));
    const orderedLessons = modules.flatMap((m) => m.lessons);
    const completedSet = new Set(completedLessonIds);

    const enrollment = (enrollmentRes.data as EnrollmentRow | null) ?? null;
    const progressPercentage =
      orderedLessons.length > 0
        ? Math.round((completedLessonIds.length / orderedLessons.length) * 100)
        : Math.round(Number(enrollment?.progress_percentage ?? 0));

    const firstIncomplete = orderedLessons.find((l) => !completedSet.has(l.id));
    const nextLessonId = firstIncomplete?.id ?? orderedLessons[0]?.id ?? null;

    return {
      course,
      modules,
      orderedLessons,
      enrollment,
      completedLessonIds,
      progressPercentage,
      nextLessonId,
      certificate: (certRes.data as CertificateRow | null) ?? null,
      linkedAssessment,
      courseAssessmentPassed,
      bestAssessmentScore,
    };
  },

  async getLessonContext(lessonId: string, userId: string): Promise<LessonContextData | null> {
    const supabase = getSupabaseClient();
    const { data: lessonData, error: lessonError } = await supabase
      .from("lessons")
      .select("*")
      .eq("id", lessonId)
      .maybeSingle();

    if (lessonError) throw lessonError;
    if (!lessonData) return null;
    const lesson = lessonData as LessonRow;

    const { data: moduleData, error: moduleError } = await supabase
      .from("course_modules")
      .select("*")
      .eq("id", lesson.module_id)
      .maybeSingle();

    if (moduleError) throw moduleError;
    if (!moduleData) return null;
    const mod = moduleData as CourseModuleRow;

    const courseDetail = await this.getCourseDetail(mod.course_id, userId);
    if (!courseDetail) return null;

    const idx = courseDetail.orderedLessons.findIndex((l) => l.id === lesson.id);
    const prevLesson = idx > 0 ? courseDetail.orderedLessons[idx - 1] : null;
    const nextLesson =
      idx >= 0 && idx < courseDetail.orderedLessons.length - 1
        ? courseDetail.orderedLessons[idx + 1]
        : null;

    return {
      lesson,
      module: mod,
      courseDetail,
      prevLesson,
      nextLesson,
      isCompleted: courseDetail.completedLessonIds.includes(lesson.id),
    };
  },

  async enrollInCourse(userId: string, courseId: string): Promise<EnrollmentRow> {
    const supabase = getSupabaseClient();
    const { data: existing, error: existingErr } = await supabase
      .from("enrollments")
      .select("*")
      .eq("user_id", userId)
      .eq("course_id", courseId)
      .maybeSingle();

    if (existingErr) throw existingErr;
    if (existing) return existing as EnrollmentRow;

    const { data, error } = await supabase
      .from("enrollments")
      .insert({
        user_id: userId,
        course_id: courseId,
        status: "active",
        progress_percentage: 0,
      })
      .select("*")
      .single();

    if (error) throw error;
    return data as EnrollmentRow;
  },

  async toggleLessonCompletion(params: {
    userId: string;
    courseId: string;
    lessonId: string;
    completed: boolean;
  }): Promise<{ completed: boolean; progressPercentage: number; status: string }> {
    const supabase = getSupabaseClient();
    const { userId, courseId, lessonId, completed } = params;

    await this.enrollInCourse(userId, courseId);

    const { error: upsertErr } = await supabase.from("lesson_progress").upsert(
      {
        user_id: userId,
        lesson_id: lessonId,
        completed,
        completed_at: completed ? new Date().toISOString() : null,
      },
      { onConflict: "user_id,lesson_id" },
    );

    if (upsertErr) throw upsertErr;

    // Recalculate exact progress from lesson_progress rows for this course
    const { data: modulesData, error: modulesErr } = await supabase
      .from("course_modules")
      .select("id")
      .eq("course_id", courseId);
    if (modulesErr) throw modulesErr;

    const moduleIds = (modulesData ?? []).map((m) => m.id);
    let lessonIds: string[] = [];
    if (moduleIds.length > 0) {
      const { data: lessonsData, error: lessonsErr } = await supabase
        .from("lessons")
        .select("id")
        .in("module_id", moduleIds);
      if (lessonsErr) throw lessonsErr;
      lessonIds = (lessonsData ?? []).map((l) => l.id);
    }

    let completedCount = 0;
    if (lessonIds.length > 0) {
      const { count, error: countErr } = await supabase
        .from("lesson_progress")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("completed", true)
        .in("lesson_id", lessonIds);
      if (countErr) throw countErr;
      completedCount = count ?? 0;
    }

    const progressPercentage =
      lessonIds.length > 0 ? Math.round((completedCount / lessonIds.length) * 100) : 0;
    const isCourseDone = lessonIds.length > 0 && completedCount === lessonIds.length;
    const status = isCourseDone ? "completed" : "active";

    const nowIso = new Date().toISOString();
    const { error: enrollUpdateErr } = await supabase
      .from("enrollments")
      .update({
        progress_percentage: progressPercentage,
        status,
        is_completed: isCourseDone,
        video_completed_at: isCourseDone ? nowIso : null,
        completed_at: isCourseDone ? nowIso : null,
      })
      .eq("user_id", userId)
      .eq("course_id", courseId);

    if (enrollUpdateErr) throw enrollUpdateErr;

    if (completed) {
      await rewardService.tryClaimVerifiedXp("lesson_complete", lessonId);
      if (isCourseDone) {
        await rewardService.tryClaimVerifiedXp("course_complete", courseId);
      }
    }

    return { completed, progressPercentage, status };
  },
};
