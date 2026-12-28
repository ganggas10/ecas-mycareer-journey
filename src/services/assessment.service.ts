import { getSupabaseClient } from "@/integrations/supabase/client";
import { rewardService } from "@/services/reward.service";
import type {
  AssessmentAttemptRecord,
  AssessmentOptionRecord,
  AssessmentQuestionWithOptions,
  AssessmentRecord,
  AssessmentResultRecord,
} from "@/types/assessment";

const CATEGORY_CAREER_MAP: Record<string, { careers: string[]; learning: string[] }> = {
  personality: {
    careers: ["Junior Frontend Web Developer", "Digital Project Coordinator", "Product Operations Associate"],
    learning: ["Personal Branding", "Digital Literacy Fundamentals"],
  },
  interest: {
    careers: ["Graphic & Digital Visual Designer", "Digital Marketing Specialist", "Junior Web Developer"],
    learning: ["Introduction to Graphic Design", "HTML and CSS Fundamentals"],
  },
  talent: {
    careers: ["Junior Data & Operations Analyst", "UI/UX Junior Designer", "Content Strategist"],
    learning: ["Introduction to Graphic Design", "Introduction to Digital Marketing"],
  },
  basic_skills: {
    careers: ["Digital Workplace Assistant", "Junior Frontend Web Developer", "Social Media Associate"],
    learning: ["Digital Literacy Fundamentals", "HTML and CSS Fundamentals"],
  },
  digital_literacy: {
    careers: ["Remote Operations Coordinator", "Junior Web Builder", "Digital Admin Specialist"],
    learning: ["Digital Literacy Fundamentals", "Personal Branding"],
  },
  career_aptitude: {
    careers: ["Junior Frontend Web Developer", "Digital Marketing Specialist", "Independent Freelancer"],
    learning: ["HTML and CSS Fundamentals", "Introduction to Digital Marketing"],
  },
  entrepreneurship: {
    careers: ["Independent Digital Freelancer", "Micro-Agency Founder", "Digital Marketing Consultant"],
    learning: ["Freelancing Fundamentals", "Personal Branding"],
  },
};

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function toScoreRecord(value: unknown): Record<string, number> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === "number") out[k] = v;
  }
  return out;
}

export const assessmentService = {
  async listPublishedAssessments(): Promise<AssessmentRecord[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("assessments")
      .select("id, title_id, title_en, description_id, description_en, category, is_published, created_at")
      .eq("is_published", true)
      .order("created_at", { ascending: true });
    if (error) throw error;

    const { data: questions } = await client
      .from("assessment_questions")
      .select("assessment_id");

    const countMap = new Map<string, number>();
    for (const q of questions ?? []) {
      countMap.set(q.assessment_id, (countMap.get(q.assessment_id) ?? 0) + 1);
    }

    return (data ?? []).map((row) => ({
      ...(row as AssessmentRecord),
      question_count: countMap.get(row.id) ?? 0,
    }));
  },

  async getAssessmentWithQuestions(assessmentId: string): Promise<{
    assessment: AssessmentRecord;
    questions: AssessmentQuestionWithOptions[];
  }> {
    const client = getSupabaseClient();
    const { data: assessment, error: aErr } = await client
      .from("assessments")
      .select("*")
      .eq("id", assessmentId)
      .single();
    if (aErr) throw aErr;

    const { data: questions, error: qErr } = await client
      .from("assessment_questions")
      .select("*")
      .eq("assessment_id", assessmentId)
      .order("display_order", { ascending: true });
    if (qErr) throw qErr;

    const qIds = (questions ?? []).map((q) => q.id);
    let options: AssessmentOptionRecord[] = [];
    if (qIds.length > 0) {
      const { data: opts, error: oErr } = await client
        .from("assessment_options")
        .select("*")
        .in("question_id", qIds)
        .order("display_order", { ascending: true });
      if (oErr) throw oErr;
      options = (opts ?? []).map((o) => ({
        ...o,
        score_value: Number(o.score_value),
      }));
    }

    const optByQ = new Map<string, AssessmentOptionRecord[]>();
    for (const opt of options) {
      const arr = optByQ.get(opt.question_id) ?? [];
      arr.push(opt);
      optByQ.set(opt.question_id, arr);
    }

    return {
      assessment: assessment as AssessmentRecord,
      questions: (questions ?? []).map((q) => ({
        ...(q as AssessmentQuestionWithOptions),
        options: optByQ.get(q.id) ?? [],
      })),
    };
  },

  async listUserAttempts(userId: string): Promise<
    Array<AssessmentAttemptRecord & { assessment_title_id: string; assessment_title_en: string }>
  > {
    const client = getSupabaseClient();
    const { data: attempts, error } = await client
      .from("assessment_attempts")
      .select("*")
      .eq("user_id", userId)
      .order("started_at", { ascending: false });
    if (error) throw error;

    const { data: assessments } = await client
      .from("assessments")
      .select("id, title_id, title_en");
    const map = new Map((assessments ?? []).map((a) => [a.id, a]));

    return (attempts ?? []).map((att) => ({
      ...(att as AssessmentAttemptRecord),
      total_score: Number(att.total_score),
      assessment_title_id: map.get(att.assessment_id)?.title_id ?? "",
      assessment_title_en: map.get(att.assessment_id)?.title_en ?? "",
    }));
  },

  async startOrResumeAttempt(
    userId: string,
    assessmentId: string
  ): Promise<{ attempt: AssessmentAttemptRecord; savedAnswers: Record<string, string> }> {
    const client = getSupabaseClient();

    // Resume existing in_progress attempt if present
    const { data: existing, error: exErr } = await client
      .from("assessment_attempts")
      .select("*")
      .eq("user_id", userId)
      .eq("assessment_id", assessmentId)
      .eq("status", "in_progress")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (exErr) throw exErr;

    let attempt = existing as AssessmentAttemptRecord | null;
    if (!attempt) {
      const { data: created, error: createErr } = await client
        .from("assessment_attempts")
        .insert({
          user_id: userId,
          assessment_id: assessmentId,
          status: "in_progress",
        })
        .select("*")
        .single();
      if (createErr) throw createErr;
      attempt = created as AssessmentAttemptRecord;
    }

    const { data: answers, error: ansErr } = await client
      .from("assessment_answers")
      .select("question_id, selected_option_id")
      .eq("attempt_id", attempt.id);
    if (ansErr) throw ansErr;

    const savedAnswers: Record<string, string> = {};
    for (const a of answers ?? []) {
      if (a.selected_option_id) savedAnswers[a.question_id] = a.selected_option_id;
    }

    return { attempt, savedAnswers };
  },

  async saveAnswer(attemptId: string, questionId: string, selectedOptionId: string) {
    const client = getSupabaseClient();
    const { error } = await client.from("assessment_answers").upsert(
      {
        attempt_id: attemptId,
        question_id: questionId,
        selected_option_id: selectedOptionId,
      },
      { onConflict: "attempt_id,question_id" }
    );
    if (error) throw error;
  },

  // Deterministic transparent scoring calculation (NO random numbers)
  async submitAttempt(params: {
    userId: string;
    attemptId: string;
    assessment: AssessmentRecord;
    questions: AssessmentQuestionWithOptions[];
    answers: Record<string, string>;
  }): Promise<AssessmentResultRecord> {
    const { userId, attemptId, assessment, questions, answers } = params;
    const client = getSupabaseClient();

    let totalPoints = 0;
    let maxPoints = 0;
    const categoryTotals: Record<string, { score: number; max: number }> = {};

    for (const q of questions) {
      const selectedId = answers[q.id];
      const maxOptScore = q.options.reduce((m, o) => Math.max(m, Number(o.score_value)), 0);
      const chosen = q.options.find((o) => o.id === selectedId);
      const earned = chosen ? Number(chosen.score_value) : 0;

      totalPoints += earned;
      maxPoints += maxOptScore;

      const dim = chosen?.category || q.options[0]?.category || "general";
      if (!categoryTotals[dim]) categoryTotals[dim] = { score: 0, max: 0 };
      categoryTotals[dim].score += earned;
      categoryTotals[dim].max += maxOptScore || 4;
    }

    const percentage = maxPoints > 0 ? Math.round((totalPoints / maxPoints) * 100) : 0;
    const skillScores: Record<string, number> = {};
    const ranked: Array<{ category: string; pct: number }> = [];

    for (const [cat, bucket] of Object.entries(categoryTotals)) {
      const pct = bucket.max > 0 ? Math.round((bucket.score / bucket.max) * 100) : 0;
      skillScores[cat] = pct;
      ranked.push({ category: cat, pct });
    }

    ranked.sort((a, b) => b.pct - a.pct);

    const topDims = ranked.slice(0, 2);
    const lowDims = ranked.length > 1 ? ranked.slice(-1) : ranked;

    const strengths = topDims.map((d) => `${d.category} (${d.pct}%)`);
    const improvementAreas = lowDims.map((d) => `${d.category} (${d.pct}%)`);

    const recConfig = CATEGORY_CAREER_MAP[assessment.category] ?? {
      careers: ["Junior Digital Specialist", "Frontend Web Developer"],
      learning: ["Digital Literacy Fundamentals"],
    };

    const topName = topDims[0]?.category || "general";
    const summaryId =
      percentage >= 80
        ? `Skor keseluruhan Anda ${percentage}%. Dimensi terkuat Anda berada di "${topName}". Lanjutkan ke roadmap dan proyek praktik untuk membangun bukti portofolio.`
        : percentage >= 60
          ? `Skor dasar Anda ${percentage}%. Anda memiliki fondasi baik pada "${topName}". Latihan rutin di Pusat Belajar akan mempercepat kesiapan karier Anda.`
          : `Skor awal Anda ${percentage}%. Memulai dari nol adalah langkah yang tepat — gunakan hasil ini sebagai panduan memilih kursus dasar terlebih dahulu.`;

    const summaryEn =
      percentage >= 80
        ? `Your overall score is ${percentage}%. Your strongest dimension is "${topName}". Continue into your roadmap and Practice Lab projects to build portfolio proof.`
        : percentage >= 60
          ? `Your baseline score is ${percentage}%. You show solid tendencies in "${topName}". Consistent Learning Center practice will build strong readiness.`
          : `Your baseline score is ${percentage}%. Starting from zero is completely normal — use this guidance to focus on foundational courses first.`;

    // 1. Mark attempt completed
    const { error: attErr } = await client
      .from("assessment_attempts")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        total_score: percentage,
      })
      .eq("id", attemptId)
      .eq("user_id", userId);
    if (attErr) throw attErr;

    // 2. Insert immutable assessment_results record
    const { data: resultRow, error: resErr } = await client
      .from("assessment_results")
      .insert({
        attempt_id: attemptId,
        user_id: userId,
        result_summary_id: summaryId,
        result_summary_en: summaryEn,
        strengths,
        improvement_areas: improvementAreas,
        career_recommendations: [...recConfig.careers, ...recConfig.learning.map((c) => `Course: ${c}`)],
        skill_scores: skillScores,
      })
      .select("*")
      .single();
    if (resErr) throw resErr;

    await rewardService.tryClaimVerifiedXp("assessment_complete", attemptId);

    return {
      ...(resultRow as AssessmentResultRecord),
      strengths: toStringArray(resultRow.strengths),
      improvement_areas: toStringArray(resultRow.improvement_areas),
      career_recommendations: toStringArray(resultRow.career_recommendations),
      skill_scores: toScoreRecord(resultRow.skill_scores),
    };
  },

  async getAttemptResult(attemptId: string): Promise<{
    result: AssessmentResultRecord;
    attempt: AssessmentAttemptRecord;
    assessment: AssessmentRecord;
  }> {
    const client = getSupabaseClient();
    const { data: resultRow, error: resErr } = await client
      .from("assessment_results")
      .select("*")
      .eq("attempt_id", attemptId)
      .single();
    if (resErr) throw resErr;

    const { data: attemptRow, error: attErr } = await client
      .from("assessment_attempts")
      .select("*")
      .eq("id", attemptId)
      .single();
    if (attErr) throw attErr;

    const { data: assessmentRow, error: aErr } = await client
      .from("assessments")
      .select("*")
      .eq("id", attemptRow.assessment_id)
      .single();
    if (aErr) throw aErr;

    return {
      result: {
        ...(resultRow as AssessmentResultRecord),
        strengths: toStringArray(resultRow.strengths),
        improvement_areas: toStringArray(resultRow.improvement_areas),
        career_recommendations: toStringArray(resultRow.career_recommendations),
        skill_scores: toScoreRecord(resultRow.skill_scores),
      },
      attempt: {
        ...(attemptRow as AssessmentAttemptRecord),
        total_score: Number(attemptRow.total_score),
      },
      assessment: assessmentRow as AssessmentRecord,
    };
  },
};
