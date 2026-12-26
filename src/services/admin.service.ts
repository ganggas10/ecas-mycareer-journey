import { getSupabaseClient } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { AppRole } from "@/types/auth";
import type { Json } from "@/types/database";

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type UserRoleRow = Database["public"]["Tables"]["user_roles"]["Row"];
export type PortfolioProfileRow = Database["public"]["Tables"]["portfolio_profiles"]["Row"];
export type CourseRow = Database["public"]["Tables"]["courses"]["Row"];
export type CourseModuleRow = Database["public"]["Tables"]["course_modules"]["Row"];
export type LessonRow = Database["public"]["Tables"]["lessons"]["Row"];
export type AssessmentRow = Database["public"]["Tables"]["assessments"]["Row"];
export type AssessmentQuestionRow = Database["public"]["Tables"]["assessment_questions"]["Row"];
export type AssessmentOptionRow = Database["public"]["Tables"]["assessment_options"]["Row"];
export type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
export type ProjectSubmissionRow = Database["public"]["Tables"]["project_submissions"]["Row"];
export type AuditLogRow = Database["public"]["Tables"]["admin_audit_logs"]["Row"];

export interface AdminOverviewData {
  stats: {
    totalUsers: number;
    onboardedUsers: number;
    publishedCourses: number;
    totalCourses: number;
    totalEnrollments: number;
    publishedAssessments: number;
    completedAttempts: number;
    pendingSubmissions: number;
    publicPortfolios: number;
  };
  auditLogs: AuditLogRow[];
}

export interface AdminUserItem {
  profile: ProfileRow;
  roles: AppRole[];
  portfolio: Pick<PortfolioProfileRow, "id" | "public_slug" | "is_public"> | null;
}

export interface AdminCourseWithStructure extends CourseRow {
  modules: Array<CourseModuleRow & { lessons: LessonRow[] }>;
}

export interface AdminCompletedEnrollment {
  enrollment_id: string;
  user_id: string;
  user_name: string;
  course_id: string;
  course_title_id: string;
  course_title_en: string;
  completed_at: string | null;
  certificate_number: string | null;
}

export interface AdminAssessmentWithQuestions extends AssessmentRow {
  questions: Array<AssessmentQuestionRow & { options: AssessmentOptionRow[] }>;
}

export interface AdminSubmissionReviewItem extends ProjectSubmissionRow {
  project_title_id: string;
  project_title_en: string;
  project_type: "simulation" | "real_world";
  user_name: string;
  user_username: string | null;
}

async function logAudit(
  actorId: string,
  action: string,
  targetTable: string,
  targetId: string | null,
  metadata: Record<string, Json> = {},
) {
  const supabase = getSupabaseClient();
  await supabase.from("admin_audit_logs").insert({
    actor_id: actorId,
    action,
    target_table: targetTable,
    target_id: targetId,
    metadata,
  });
}

export const adminService = {
  async getOverview(): Promise<AdminOverviewData> {
    const supabase = getSupabaseClient();

    const [
      usersCount,
      onboardedCount,
      coursesAllCount,
      coursesPubCount,
      enrollmentsCount,
      assessmentsPubCount,
      completedAttemptsCount,
      pendingSubmissionsCount,
      publicPortfoliosCount,
      auditLogsRes,
    ] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("onboarding_completed", true),
      supabase.from("courses").select("id", { count: "exact", head: true }),
      supabase
        .from("courses")
        .select("id", { count: "exact", head: true })
        .eq("is_published", true),
      supabase.from("enrollments").select("id", { count: "exact", head: true }),
      supabase
        .from("assessments")
        .select("id", { count: "exact", head: true })
        .eq("is_published", true),
      supabase
        .from("assessment_attempts")
        .select("id", { count: "exact", head: true })
        .eq("status", "completed"),
      supabase
        .from("project_submissions")
        .select("id", { count: "exact", head: true })
        .in("status", ["submitted", "under_review"]),
      supabase
        .from("portfolio_profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_public", true),
      supabase
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    if (usersCount.error) throw usersCount.error;
    if (auditLogsRes.error) throw auditLogsRes.error;

    return {
      stats: {
        totalUsers: usersCount.count ?? 0,
        onboardedUsers: onboardedCount.count ?? 0,
        totalCourses: coursesAllCount.count ?? 0,
        publishedCourses: coursesPubCount.count ?? 0,
        totalEnrollments: enrollmentsCount.count ?? 0,
        publishedAssessments: assessmentsPubCount.count ?? 0,
        completedAttempts: completedAttemptsCount.count ?? 0,
        pendingSubmissions: pendingSubmissionsCount.count ?? 0,
        publicPortfolios: publicPortfoliosCount.count ?? 0,
      },
      auditLogs: (auditLogsRes.data ?? []) as AuditLogRow[],
    };
  },

  // ---------------------------------------------------------------------------
  // USERS, ROLES & PORTFOLIO MODERATION
  // ---------------------------------------------------------------------------
  async listUsers(): Promise<AdminUserItem[]> {
    const supabase = getSupabaseClient();
    const [profilesRes, rolesRes, portfoliosRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(200),
      supabase.from("user_roles").select("*"),
      supabase.from("portfolio_profiles").select("id, user_id, public_slug, is_public"),
    ]);

    if (profilesRes.error) throw profilesRes.error;
    if (rolesRes.error) throw rolesRes.error;
    if (portfoliosRes.error) throw portfoliosRes.error;

    const rolesByUser = new Map<string, AppRole[]>();
    for (const r of (rolesRes.data ?? []) as UserRoleRow[]) {
      const arr = rolesByUser.get(r.user_id) ?? [];
      arr.push(r.role);
      rolesByUser.set(r.user_id, arr);
    }

    const portfolioByUser = new Map<
      string,
      Pick<PortfolioProfileRow, "id" | "public_slug" | "is_public">
    >();
    for (const p of portfoliosRes.data ?? []) {
      portfolioByUser.set(p.user_id, {
        id: p.id,
        public_slug: p.public_slug,
        is_public: p.is_public,
      });
    }

    return ((profilesRes.data ?? []) as ProfileRow[]).map((profile) => ({
      profile,
      roles: rolesByUser.get(profile.id) ?? ["user"],
      portfolio: portfolioByUser.get(profile.id) ?? null,
    }));
  },

  async grantUserRole(actorId: string, targetUserId: string, role: AppRole): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("user_roles")
      .upsert({ user_id: targetUserId, role }, { onConflict: "user_id,role" });
    if (error) throw error;
    await logAudit(actorId, "grant_role", "user_roles", targetUserId, { role });
  },

  async revokeUserRole(actorId: string, targetUserId: string, role: AppRole): Promise<void> {
    if (actorId === targetUserId && role === "admin") {
      throw new Error("CANNOT_REMOVE_OWN_ADMIN");
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", targetUserId)
      .eq("role", role);
    if (error) throw error;
    await logAudit(actorId, "revoke_role", "user_roles", targetUserId, { role });
  },

  async setPortfolioVisibility(
    actorId: string,
    portfolioId: string,
    isPublic: boolean,
  ): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("portfolio_profiles")
      .update({ is_public: isPublic })
      .eq("id", portfolioId);
    if (error) throw error;
    await logAudit(actorId, isPublic ? "publish_portfolio" : "unpublish_portfolio", "portfolio_profiles", portfolioId, {
      is_public: isPublic,
    });
  },

  // ---------------------------------------------------------------------------
  // COURSES, MODULES, LESSONS & VERIFIED CERTIFICATES
  // ---------------------------------------------------------------------------
  async listCoursesFull(): Promise<{
    courses: AdminCourseWithStructure[];
    completedEnrollments: AdminCompletedEnrollment[];
  }> {
    const supabase = getSupabaseClient();
    const [coursesRes, modulesRes, lessonsRes, enrollmentsRes, certsRes, profilesRes] =
      await Promise.all([
        supabase.from("courses").select("*").order("created_at", { ascending: false }),
        supabase.from("course_modules").select("*").order("display_order", { ascending: true }),
        supabase.from("lessons").select("*").order("display_order", { ascending: true }),
        supabase
          .from("enrollments")
          .select("*")
          .eq("status", "completed")
          .order("completed_at", { ascending: false })
          .limit(100),
        supabase.from("certificates").select("*"),
        supabase.from("profiles").select("id, full_name"),
      ]);

    if (coursesRes.error) throw coursesRes.error;
    if (modulesRes.error) throw modulesRes.error;
    if (lessonsRes.error) throw lessonsRes.error;

    const lessonsByMod = new Map<string, LessonRow[]>();
    for (const l of (lessonsRes.data ?? []) as LessonRow[]) {
      const list = lessonsByMod.get(l.module_id) ?? [];
      list.push(l);
      lessonsByMod.set(l.module_id, list);
    }

    const modsByCourse = new Map<string, Array<CourseModuleRow & { lessons: LessonRow[] }>>();
    for (const m of (modulesRes.data ?? []) as CourseModuleRow[]) {
      const list = modsByCourse.get(m.course_id) ?? [];
      list.push({ ...m, lessons: lessonsByMod.get(m.id) ?? [] });
      modsByCourse.set(m.course_id, list);
    }

    const rawCourses = (coursesRes.data ?? []) as CourseRow[];
    const courses: AdminCourseWithStructure[] = rawCourses.map((c) => ({
      ...c,
      modules: modsByCourse.get(c.id) ?? [],
    }));

    const courseMap = new Map(rawCourses.map((c) => [c.id, c]));
    const nameMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p.full_name || "Pengguna"]));
    const certMap = new Map(
      (certsRes.data ?? []).map((cert) => [`${cert.user_id}:${cert.course_id}`, cert.certificate_number]),
    );

    const completedEnrollments: AdminCompletedEnrollment[] = (enrollmentsRes.data ?? []).map((e) => {
      const course = courseMap.get(e.course_id);
      return {
        enrollment_id: e.id,
        user_id: e.user_id,
        user_name: nameMap.get(e.user_id) ?? e.user_id.slice(0, 8),
        course_id: e.course_id,
        course_title_id: course?.title_id ?? "Kursus",
        course_title_en: course?.title_en ?? "Course",
        completed_at: e.completed_at,
        certificate_number: certMap.get(`${e.user_id}:${e.course_id}`) ?? null,
      };
    });

    return { courses, completedEnrollments };
  },

  async saveCourse(
    actorId: string,
    payload: {
      id?: string;
      title_id: string;
      title_en: string;
      description_id: string;
      description_en: string;
      category: string;
      difficulty: string;
      is_published: boolean;
      is_free: boolean;
    },
  ): Promise<CourseRow> {
    const supabase = getSupabaseClient();
    const record = {
      title_id: payload.title_id.trim(),
      title_en: payload.title_en.trim(),
      description_id: payload.description_id.trim(),
      description_en: payload.description_en.trim(),
      category: payload.category,
      difficulty: payload.difficulty,
      is_published: payload.is_published,
      is_free: payload.is_free,
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from("courses")
        .update(record)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      await logAudit(actorId, "update_course", "courses", payload.id, {
        title_id: record.title_id,
        is_published: record.is_published,
      });
      return data as CourseRow;
    }

    const { data, error } = await supabase
      .from("courses")
      .insert({ ...record, instructor_id: actorId })
      .select("*")
      .single();
    if (error) throw error;
    await logAudit(actorId, "create_course", "courses", data.id, { title_id: record.title_id });
    return data as CourseRow;
  },

  async deleteCourse(actorId: string, courseId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("courses").delete().eq("id", courseId);
    if (error) throw error;
    await logAudit(actorId, "delete_course", "courses", courseId);
  },

  async createModule(
    actorId: string,
    payload: { course_id: string; title_id: string; title_en: string; display_order: number },
  ): Promise<CourseModuleRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("course_modules")
      .insert({
        course_id: payload.course_id,
        title_id: payload.title_id.trim(),
        title_en: payload.title_en.trim(),
        display_order: payload.display_order,
      })
      .select("*")
      .single();
    if (error) throw error;
    await logAudit(actorId, "create_module", "course_modules", data.id, {
      course_id: payload.course_id,
    });
    return data as CourseModuleRow;
  },

  async deleteModule(actorId: string, moduleId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("course_modules").delete().eq("id", moduleId);
    if (error) throw error;
    await logAudit(actorId, "delete_module", "course_modules", moduleId);
  },

  async createLesson(
    actorId: string,
    payload: {
      module_id: string;
      title_id: string;
      title_en: string;
      content_id: string;
      content_en: string;
      video_url: string | null;
      duration_minutes: number;
      display_order: number;
    },
  ): Promise<LessonRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("lessons")
      .insert({
        module_id: payload.module_id,
        title_id: payload.title_id.trim(),
        title_en: payload.title_en.trim(),
        content_id: payload.content_id.trim(),
        content_en: payload.content_en.trim(),
        video_url: payload.video_url?.trim() || null,
        duration_minutes: Math.max(1, payload.duration_minutes),
        display_order: payload.display_order,
      })
      .select("*")
      .single();
    if (error) throw error;
    await logAudit(actorId, "create_lesson", "lessons", data.id, { module_id: payload.module_id });
    return data as LessonRow;
  },

  async deleteLesson(actorId: string, lessonId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("lessons").delete().eq("id", lessonId);
    if (error) throw error;
    await logAudit(actorId, "delete_lesson", "lessons", lessonId);
  },

  async issueVerifiedCertificate(
    actorId: string,
    targetUserId: string,
    courseId: string,
  ): Promise<void> {
    const supabase = getSupabaseClient();
    const stamp = Date.now().toString(36).toUpperCase();
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    const certificateNumber = `MCJ-${new Date().getFullYear()}-${stamp.slice(-4)}${rand}`;
    const verificationCode = `VER-${stamp}-${rand}`;

    const { data, error } = await supabase
      .from("certificates")
      .insert({
        user_id: targetUserId,
        course_id: courseId,
        certificate_number: certificateNumber,
        verification_code: verificationCode,
      })
      .select("id")
      .single();

    if (error) throw error;

    await Promise.all([
      logAudit(actorId, "issue_certificate", "certificates", data.id, {
        user_id: targetUserId,
        course_id: courseId,
        certificate_number: certificateNumber,
      }),
      supabase.from("notifications").insert({
        user_id: targetUserId,
        title_id: "Sertifikat Terverifikasi Diterbitkan",
        title_en: "Verified Certificate Issued",
        message_id: `Selamat! Sertifikat bernomor ${certificateNumber} kini tersedia di Portofolio dan Dasbor Anda.`,
        message_en: `Congratulations! Certificate ${certificateNumber} is now available in your Portfolio and Dashboard.`,
        notification_type: "achievement",
      }),
    ]);
  },

  // ---------------------------------------------------------------------------
  // ASSESSMENTS, QUESTIONS & OPTIONS
  // ---------------------------------------------------------------------------
  async listAssessmentsFull(): Promise<AdminAssessmentWithQuestions[]> {
    const supabase = getSupabaseClient();
    const [assessRes, qRes, optRes] = await Promise.all([
      supabase.from("assessments").select("*").order("created_at", { ascending: false }),
      supabase.from("assessment_questions").select("*").order("display_order", { ascending: true }),
      supabase.from("assessment_options").select("*").order("display_order", { ascending: true }),
    ]);

    if (assessRes.error) throw assessRes.error;
    if (qRes.error) throw qRes.error;
    if (optRes.error) throw optRes.error;

    const optsByQ = new Map<string, AssessmentOptionRow[]>();
    for (const o of (optRes.data ?? []) as AssessmentOptionRow[]) {
      const list = optsByQ.get(o.question_id) ?? [];
      list.push(o);
      optsByQ.set(o.question_id, list);
    }

    const qsByA = new Map<string, Array<AssessmentQuestionRow & { options: AssessmentOptionRow[] }>>();
    for (const q of (qRes.data ?? []) as AssessmentQuestionRow[]) {
      const list = qsByA.get(q.assessment_id) ?? [];
      list.push({ ...q, options: optsByQ.get(q.id) ?? [] });
      qsByA.set(q.assessment_id, list);
    }

    return ((assessRes.data ?? []) as AssessmentRow[]).map((a) => ({
      ...a,
      questions: qsByA.get(a.id) ?? [],
    }));
  },

  async saveAssessment(
    actorId: string,
    payload: {
      id?: string;
      title_id: string;
      title_en: string;
      description_id: string;
      description_en: string;
      category: string;
      is_published: boolean;
    },
  ): Promise<AssessmentRow> {
    const supabase = getSupabaseClient();
    const record = {
      title_id: payload.title_id.trim(),
      title_en: payload.title_en.trim(),
      description_id: payload.description_id.trim(),
      description_en: payload.description_en.trim(),
      category: payload.category,
      is_published: payload.is_published,
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from("assessments")
        .update(record)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      await logAudit(actorId, "update_assessment", "assessments", payload.id, {
        is_published: record.is_published,
      });
      return data as AssessmentRow;
    }

    const { data, error } = await supabase
      .from("assessments")
      .insert(record)
      .select("*")
      .single();
    if (error) throw error;
    await logAudit(actorId, "create_assessment", "assessments", data.id, {
      title_id: record.title_id,
    });
    return data as AssessmentRow;
  },

  async deleteAssessment(actorId: string, assessmentId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("assessments").delete().eq("id", assessmentId);
    if (error) throw error;
    await logAudit(actorId, "delete_assessment", "assessments", assessmentId);
  },

  async createQuestion(
    actorId: string,
    payload: {
      assessment_id: string;
      question_id: string;
      question_en: string;
      question_type: string;
      display_order: number;
    },
  ): Promise<AssessmentQuestionRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("assessment_questions")
      .insert({
        assessment_id: payload.assessment_id,
        question_id: payload.question_id.trim(),
        question_en: payload.question_en.trim(),
        question_type: payload.question_type,
        display_order: payload.display_order,
        is_required: true,
      })
      .select("*")
      .single();
    if (error) throw error;
    await logAudit(actorId, "create_question", "assessment_questions", data.id, {
      assessment_id: payload.assessment_id,
    });
    return data as AssessmentQuestionRow;
  },

  async deleteQuestion(actorId: string, questionId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("assessment_questions").delete().eq("id", questionId);
    if (error) throw error;
    await logAudit(actorId, "delete_question", "assessment_questions", questionId);
  },

  async createOption(
    actorId: string,
    payload: {
      question_id: string;
      option_id: string;
      option_en: string;
      score_value: number;
      category: string;
      display_order: number;
    },
  ): Promise<AssessmentOptionRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("assessment_options")
      .insert({
        question_id: payload.question_id,
        option_id: payload.option_id.trim(),
        option_en: payload.option_en.trim(),
        score_value: payload.score_value,
        category: payload.category.trim() || "general",
        display_order: payload.display_order,
      })
      .select("*")
      .single();
    if (error) throw error;
    await logAudit(actorId, "create_option", "assessment_options", data.id, {
      question_id: payload.question_id,
    });
    return data as AssessmentOptionRow;
  },

  async deleteOption(actorId: string, optionId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("assessment_options").delete().eq("id", optionId);
    if (error) throw error;
    await logAudit(actorId, "delete_option", "assessment_options", optionId);
  },

  // ---------------------------------------------------------------------------
  // PROJECTS CRUD & SUBMISSION REVIEWS
  // ---------------------------------------------------------------------------
  async listProjectsAndSubmissions(): Promise<{
    projects: ProjectRow[];
    submissions: AdminSubmissionReviewItem[];
  }> {
    const supabase = getSupabaseClient();
    const [projectsRes, subsRes, profilesRes] = await Promise.all([
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase
        .from("project_submissions")
        .select("*")
        .order("submitted_at", { ascending: false })
        .limit(200),
      supabase.from("profiles").select("id, full_name, username"),
    ]);

    if (projectsRes.error) throw projectsRes.error;
    if (subsRes.error) throw subsRes.error;

    const projects = (projectsRes.data ?? []) as ProjectRow[];
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));

    const submissions: AdminSubmissionReviewItem[] = (
      (subsRes.data ?? []) as ProjectSubmissionRow[]
    ).map((sub) => {
      const proj = projectMap.get(sub.project_id);
      const prof = profileMap.get(sub.user_id);
      return {
        ...sub,
        project_title_id: proj?.title_id ?? "Proyek",
        project_title_en: proj?.title_en ?? "Project",
        project_type: proj?.project_type ?? "simulation",
        user_name: prof?.full_name || "Pengguna",
        user_username: prof?.username ?? null,
      };
    });

    return { projects, submissions };
  },

  async saveProject(
    actorId: string,
    payload: {
      id?: string;
      title_id: string;
      title_en: string;
      description_id: string;
      description_en: string;
      category: string;
      difficulty: string;
      project_type: "simulation" | "real_world";
      instructions: string[];
      is_published: boolean;
    },
  ): Promise<ProjectRow> {
    const supabase = getSupabaseClient();
    const record = {
      title_id: payload.title_id.trim(),
      title_en: payload.title_en.trim(),
      description_id: payload.description_id.trim(),
      description_en: payload.description_en.trim(),
      category: payload.category,
      difficulty: payload.difficulty,
      project_type: payload.project_type,
      instructions: payload.instructions as unknown as Json,
      is_published: payload.is_published,
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from("projects")
        .update(record)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      await logAudit(actorId, "update_project", "projects", payload.id, {
        is_published: record.is_published,
      });
      return data as ProjectRow;
    }

    const { data, error } = await supabase
      .from("projects")
      .insert(record)
      .select("*")
      .single();
    if (error) throw error;
    await logAudit(actorId, "create_project", "projects", data.id, { title_id: record.title_id });
    return data as ProjectRow;
  },

  async deleteProject(actorId: string, projectId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("projects").delete().eq("id", projectId);
    if (error) throw error;
    await logAudit(actorId, "delete_project", "projects", projectId);
  },

  async reviewSubmission(
    actorId: string,
    payload: {
      submissionId: string;
      targetUserId: string;
      projectTitleId: string;
      projectTitleEn: string;
      status: "submitted" | "under_review" | "approved" | "revision_required";
      score: number | null;
      feedback: string | null;
    },
  ): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("project_submissions")
      .update({
        status: payload.status,
        score: payload.score,
        feedback: payload.feedback?.trim() || null,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", payload.submissionId);

    if (error) throw error;

    await Promise.all([
      logAudit(actorId, "review_submission", "project_submissions", payload.submissionId, {
        status: payload.status,
        score: payload.score,
      }),
      supabase.from("notifications").insert({
        user_id: payload.targetUserId,
        title_id: `Status Proyek Diperbarui: ${payload.projectTitleId}`,
        title_en: `Project Submission Updated: ${payload.projectTitleEn}`,
        message_id: `Status pengumpulan proyek Anda kini "${payload.status}". Buka Lab Praktik untuk membaca detail masukan reviewer.`,
        message_en: `Your project submission status is now "${payload.status}". Open the Practice Lab to view reviewer feedback.`,
        notification_type: "project",
      }),
    ]);
  },
};
