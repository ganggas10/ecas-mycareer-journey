import { getSupabaseClient } from "@/integrations/supabase/client";
import { rewardService } from "@/services/reward.service";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/types/database";

export type CareerPathRow = Database["public"]["Tables"]["career_paths"]["Row"];
export type CareerRecRuleRow = Database["public"]["Tables"]["career_recommendation_rules"]["Row"];
export type RoadmapTemplateStageRow = Database["public"]["Tables"]["roadmap_template_stages"]["Row"];
export type CourseQuizRow = Database["public"]["Tables"]["course_quizzes"]["Row"];
export type QuizQuestionRow = Database["public"]["Tables"]["quiz_questions"]["Row"];
export type QuizAttemptRow = Database["public"]["Tables"]["quiz_attempts"]["Row"];
export type CommunityRow = Database["public"]["Tables"]["communities"]["Row"];
export type CommunityPostRow = Database["public"]["Tables"]["community_posts"]["Row"];
export type CommunityCommentRow = Database["public"]["Tables"]["community_comments"]["Row"];
export type MentorRow = Database["public"]["Tables"]["mentors"]["Row"];
export type CareerArticleRow = Database["public"]["Tables"]["career_articles"]["Row"];

export interface QuizOptionItem {
  key: string;
  text_id: string;
  text_en: string;
}

export interface QuizWithQuestions extends CourseQuizRow {
  questions: Array<QuizQuestionRow & { parsedOptions: QuizOptionItem[] }>;
}

export interface CommunityPostWithMeta extends CommunityPostRow {
  author_name: string;
  author_avatar: string | null;
  community_name: string;
  comments: Array<CommunityCommentRow & { author_name: string }>;
}

export interface CommunityWithStats extends CommunityRow {
  member_count: number;
  is_joined: boolean;
}

export function parseQuizOptions(raw: Json | undefined): QuizOptionItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is Record<string, Json> => Boolean(v && typeof v === "object" && !Array.isArray(v)))
    .map((o) => ({
      key: String(o.key ?? ""),
      text_id: String(o.text_id ?? ""),
      text_en: String(o.text_en ?? ""),
    }))
    .filter((o) => o.key && (o.text_id || o.text_en));
}

export function parseStringList(raw: Json | undefined): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === "string").map((s) => s.trim()).filter(Boolean);
}

export const platformCmsService = {
  // ---------------------------------------------------------------------------
  // CAREER PATHS, RECOMMENDATION RULES & ROADMAP TEMPLATE STAGES
  // ---------------------------------------------------------------------------
  async listAllCareerPaths(): Promise<CareerPathRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("career_paths")
      .select("*")
      .order("title_id", { ascending: true });
    if (error) throw error;
    return (data ?? []) as CareerPathRow[];
  },

  async saveCareerPath(payload: {
    id?: string;
    title_id: string;
    title_en: string;
    description_id: string;
    description_en: string;
    category: string;
    skill_requirements: string[];
    is_published: boolean;
  }): Promise<CareerPathRow> {
    const supabase = getSupabaseClient();
    const rec = {
      title_id: payload.title_id.trim(),
      title_en: payload.title_en.trim() || payload.title_id.trim(),
      description_id: payload.description_id.trim(),
      description_en: payload.description_en.trim() || payload.description_id.trim(),
      category: payload.category,
      skill_requirements: payload.skill_requirements as unknown as Json,
      is_published: payload.is_published,
    };
    if (payload.id) {
      const { data, error } = await supabase
        .from("career_paths")
        .update(rec)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as CareerPathRow;
    }
    const { data, error } = await supabase.from("career_paths").insert(rec).select("*").single();
    if (error) throw error;
    return data as CareerPathRow;
  },

  async deleteCareerPath(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("career_paths").delete().eq("id", id);
    if (error) throw error;
  },

  async listRecommendationRules(): Promise<CareerRecRuleRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("career_recommendation_rules")
      .select("*")
      .order("assessment_category", { ascending: true })
      .order("priority", { ascending: true });
    if (error) throw error;
    return (data ?? []) as CareerRecRuleRow[];
  },

  async saveRecommendationRule(payload: {
    id?: string;
    assessment_category: CareerRecRuleRow["assessment_category"];
    dimension_key: string;
    min_score: number;
    career_path_id: string;
    recommended_course_ids: string[];
    recommendation_note_id: string;
    recommendation_note_en: string;
    priority: number;
    is_active: boolean;
  }): Promise<CareerRecRuleRow> {
    const supabase = getSupabaseClient();
    const rec = {
      assessment_category: payload.assessment_category,
      dimension_key: payload.dimension_key.trim() || "general",
      min_score: payload.min_score,
      career_path_id: payload.career_path_id,
      recommended_course_ids: payload.recommended_course_ids as unknown as Json,
      recommendation_note_id: payload.recommendation_note_id.trim(),
      recommendation_note_en: payload.recommendation_note_en.trim() || payload.recommendation_note_id.trim(),
      priority: payload.priority,
      is_active: payload.is_active,
    };
    if (payload.id) {
      const { data, error } = await supabase
        .from("career_recommendation_rules")
        .update(rec)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as CareerRecRuleRow;
    }
    const { data, error } = await supabase
      .from("career_recommendation_rules")
      .insert(rec)
      .select("*")
      .single();
    if (error) throw error;
    return data as CareerRecRuleRow;
  },

  async deleteRecommendationRule(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("career_recommendation_rules").delete().eq("id", id);
    if (error) throw error;
  },

  async listRoadmapTemplateStages(careerPathId?: string): Promise<RoadmapTemplateStageRow[]> {
    const supabase = getSupabaseClient();
    let q = supabase
      .from("roadmap_template_stages")
      .select("*")
      .order("level", { ascending: true })
      .order("display_order", { ascending: true });
    if (careerPathId) q = q.eq("career_path_id", careerPathId);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as RoadmapTemplateStageRow[];
  },

  async saveRoadmapTemplateStage(payload: {
    id?: string;
    career_path_id: string;
    level: number;
    display_order: number;
    title_id: string;
    title_en: string;
    description_id: string;
    description_en: string;
    required_skills: string[];
    recommended_course_id: string | null;
    recommended_project_id: string | null;
    completion_requirement: string;
  }): Promise<RoadmapTemplateStageRow> {
    const supabase = getSupabaseClient();
    const rec = {
      career_path_id: payload.career_path_id,
      level: payload.level,
      display_order: payload.display_order,
      title_id: payload.title_id.trim(),
      title_en: payload.title_en.trim() || payload.title_id.trim(),
      description_id: payload.description_id.trim(),
      description_en: payload.description_en.trim() || payload.description_id.trim(),
      required_skills: payload.required_skills as unknown as Json,
      recommended_course_id: payload.recommended_course_id || null,
      recommended_project_id: payload.recommended_project_id || null,
      completion_requirement: payload.completion_requirement.trim(),
    };
    if (payload.id) {
      const { data, error } = await supabase
        .from("roadmap_template_stages")
        .update(rec)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as RoadmapTemplateStageRow;
    }
    const { data, error } = await supabase
      .from("roadmap_template_stages")
      .insert(rec)
      .select("*")
      .single();
    if (error) throw error;
    return data as RoadmapTemplateStageRow;
  },

  async deleteRoadmapTemplateStage(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("roadmap_template_stages").delete().eq("id", id);
    if (error) throw error;
  },

  // ---------------------------------------------------------------------------
  // COURSE QUIZZES (ADMIN CRUD + USER TAKING + AUTO-GRADING)
  // ---------------------------------------------------------------------------
  async listCourseQuizzes(courseId: string): Promise<QuizWithQuestions[]> {
    const supabase = getSupabaseClient();
    const { data: quizzes, error: qErr } = await supabase
      .from("course_quizzes")
      .select("*")
      .eq("course_id", courseId)
      .order("created_at", { ascending: true });
    if (qErr) throw qErr;
    const rows = (quizzes ?? []) as CourseQuizRow[];
    if (rows.length === 0) return [];

    const { data: questions, error: qsErr } = await supabase
      .from("quiz_questions")
      .select("*")
      .in("quiz_id", rows.map((r) => r.id))
      .order("display_order", { ascending: true });
    if (qsErr) throw qsErr;

    const qMap = new Map<string, Array<QuizQuestionRow & { parsedOptions: QuizOptionItem[] }>>();
    for (const q of (questions ?? []) as QuizQuestionRow[]) {
      const list = qMap.get(q.quiz_id) ?? [];
      list.push({ ...q, parsedOptions: parseQuizOptions(q.options) });
      qMap.set(q.quiz_id, list);
    }

    return rows.map((quiz) => ({
      ...quiz,
      questions: qMap.get(quiz.id) ?? [],
    }));
  },

  async saveCourseQuiz(payload: {
    id?: string;
    course_id: string;
    title_id: string;
    title_en: string;
    description_id: string;
    description_en: string;
    passing_score: number;
    xp_reward: number;
    is_published: boolean;
  }): Promise<CourseQuizRow> {
    const supabase = getSupabaseClient();
    const rec = {
      course_id: payload.course_id,
      title_id: payload.title_id.trim(),
      title_en: payload.title_en.trim() || payload.title_id.trim(),
      description_id: payload.description_id.trim(),
      description_en: payload.description_en.trim() || payload.description_id.trim(),
      passing_score: payload.passing_score,
      xp_reward: payload.xp_reward,
      is_published: payload.is_published,
    };
    if (payload.id) {
      const { data, error } = await supabase
        .from("course_quizzes")
        .update(rec)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as CourseQuizRow;
    }
    const { data, error } = await supabase.from("course_quizzes").insert(rec).select("*").single();
    if (error) throw error;
    return data as CourseQuizRow;
  },

  async deleteCourseQuiz(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("course_quizzes").delete().eq("id", id);
    if (error) throw error;
  },

  async addQuizQuestion(payload: {
    quiz_id: string;
    question_id: string;
    question_en: string;
    options: QuizOptionItem[];
    correct_option_key: string;
    display_order: number;
  }): Promise<QuizQuestionRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("quiz_questions")
      .insert({
        quiz_id: payload.quiz_id,
        question_id: payload.question_id.trim(),
        question_en: payload.question_en.trim() || payload.question_id.trim(),
        options: payload.options as unknown as Json,
        correct_option_key: payload.correct_option_key,
        display_order: payload.display_order,
      })
      .select("*")
      .single();
    if (error) throw error;
    return data as QuizQuestionRow;
  },

  async deleteQuizQuestion(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("quiz_questions").delete().eq("id", id);
    if (error) throw error;
  },

  async listMyQuizAttempts(userId: string, quizIds: string[]): Promise<QuizAttemptRow[]> {
    if (quizIds.length === 0) return [];
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("quiz_attempts")
      .select("*")
      .eq("user_id", userId)
      .in("quiz_id", quizIds)
      .order("completed_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as QuizAttemptRow[];
  },

  async submitQuizAttempt(
    userId: string,
    quiz: QuizWithQuestions,
    answers: Record<string, string>,
  ): Promise<QuizAttemptRow> {
    const total = quiz.questions.length;
    let correct = 0;
    for (const q of quiz.questions) {
      if (answers[q.id] && answers[q.id] === q.correct_option_key) {
        correct += 1;
      }
    }
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;
    const passed = score >= quiz.passing_score;

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("quiz_attempts")
      .insert({
        quiz_id: quiz.id,
        user_id: userId,
        answers: answers as unknown as Json,
        score,
        passed,
      })
      .select("*")
      .single();
    if (error) throw error;

    if (passed) {
      await rewardService.tryClaimVerifiedXp("quiz_passed", quiz.id);
    }
    return data as QuizAttemptRow;
  },

  // ---------------------------------------------------------------------------
  // COMMUNITIES, POSTS, COMMENTS & MENTORS
  // ---------------------------------------------------------------------------
  async listCommunities(userId?: string): Promise<CommunityWithStats[]> {
    const supabase = getSupabaseClient();
    const [commsRes, membersRes] = await Promise.all([
      supabase.from("communities").select("*").order("created_at", { ascending: true }),
      supabase.from("community_members").select("community_id, user_id"),
    ]);
    if (commsRes.error) throw commsRes.error;
    const members = membersRes.data ?? [];

    return ((commsRes.data ?? []) as CommunityRow[]).map((c) => {
      const mList = members.filter((m) => m.community_id === c.id);
      return {
        ...c,
        member_count: mList.length,
        is_joined: Boolean(userId && mList.some((m) => m.user_id === userId)),
      };
    });
  },

  async toggleJoinCommunity(userId: string, communityId: string, currentlyJoined: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    if (currentlyJoined) {
      const { error } = await supabase
        .from("community_members")
        .delete()
        .eq("community_id", communityId)
        .eq("user_id", userId);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("community_members")
        .insert({ community_id: communityId, user_id: userId });
      if (error) throw error;
    }
  },

  async listCommunityPosts(communityId?: string): Promise<CommunityPostWithMeta[]> {
    const supabase = getSupabaseClient();
    let q = supabase.from("community_posts").select("*").order("created_at", { ascending: false }).limit(60);
    if (communityId) q = q.eq("community_id", communityId);

    const { data: posts, error: pErr } = await q;
    if (pErr) throw pErr;
    const rows = (posts ?? []) as CommunityPostRow[];
    if (rows.length === 0) return [];

    const postIds = rows.map((p) => p.id);
    const commIds = Array.from(new Set(rows.map((p) => p.community_id)));

    const [commentsRes, commsRes] = await Promise.all([
      supabase.from("community_comments").select("*").in("post_id", postIds).order("created_at", { ascending: true }),
      supabase.from("communities").select("id, name").in("id", commIds),
    ]);

    const comments = (commentsRes.data ?? []) as CommunityCommentRow[];
    const authorIds = Array.from(
      new Set([...rows.map((p) => p.author_user_id), ...comments.map((c) => c.author_user_id)]),
    );

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", authorIds);

    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
    const commMap = new Map((commsRes.data ?? []).map((c) => [c.id, c.name]));

    return rows.map((post) => {
      const author = profileMap.get(post.author_user_id);
      const postComments = comments
        .filter((c) => c.post_id === post.id)
        .map((c) => ({
          ...c,
          author_name: profileMap.get(c.author_user_id)?.full_name || "Member",
        }));
      return {
        ...post,
        author_name: author?.full_name || "Member",
        author_avatar: author?.avatar_url ?? null,
        community_name: commMap.get(post.community_id) ?? "Komunitas",
        comments: postComments,
      };
    });
  },

  async createCommunityPost(userId: string, communityId: string, title: string, content: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("community_posts").insert({
      community_id: communityId,
      author_user_id: userId,
      title: title.trim(),
      content: content.trim(),
    });
    if (error) throw error;
  },

  async createCommunityComment(userId: string, postId: string, content: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("community_comments").insert({
      post_id: postId,
      author_user_id: userId,
      content: content.trim(),
    });
    if (error) throw error;
  },

  async saveCommunity(payload: {
    id?: string;
    name: string;
    category: string;
    description: string;
    is_active: boolean;
  }): Promise<CommunityRow> {
    const supabase = getSupabaseClient();
    const slug = payload.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    if (payload.id) {
      const { data, error } = await supabase
        .from("communities")
        .update({
          name: payload.name.trim(),
          category: payload.category,
          description: payload.description.trim(),
          is_active: payload.is_active,
        })
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as CommunityRow;
    }
    const { data, error } = await supabase
      .from("communities")
      .insert({
        name: payload.name.trim(),
        slug: `${slug}-${Date.now().toString(36)}`,
        category: payload.category,
        description: payload.description.trim(),
        is_active: payload.is_active,
      })
      .select("*")
      .single();
    if (error) throw error;
    return data as CommunityRow;
  },

  async setPostHidden(postId: string, isHidden: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("community_posts")
      .update({ is_hidden: isHidden })
      .eq("id", postId);
    if (error) throw error;
  },

  async setCommentHidden(commentId: string, isHidden: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("community_comments")
      .update({ is_hidden: isHidden })
      .eq("id", commentId);
    if (error) throw error;
  },

  async listMentors(): Promise<MentorRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("mentors")
      .select("*")
      .order("is_verified", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as MentorRow[];
  },

  async saveMentor(payload: {
    id?: string;
    full_name: string;
    title: string;
    company: string;
    expertise: string[];
    bio: string;
    session_info: string;
    contact_url: string | null;
    is_verified: boolean;
    is_active: boolean;
  }): Promise<MentorRow> {
    const supabase = getSupabaseClient();
    const rec = {
      full_name: payload.full_name.trim(),
      title: payload.title.trim(),
      company: payload.company.trim(),
      expertise: payload.expertise as unknown as Json,
      bio: payload.bio.trim(),
      session_info: payload.session_info.trim(),
      contact_url: payload.contact_url?.trim() || null,
      is_verified: payload.is_verified,
      is_active: payload.is_active,
    };
    if (payload.id) {
      const { data, error } = await supabase
        .from("mentors")
        .update(rec)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as MentorRow;
    }
    const { data, error } = await supabase.from("mentors").insert(rec).select("*").single();
    if (error) throw error;
    return data as MentorRow;
  },

  async deleteMentor(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("mentors").delete().eq("id", id);
    if (error) throw error;
  },

  // ---------------------------------------------------------------------------
  // CAREER ARTICLES CMS
  // ---------------------------------------------------------------------------
  async listCareerArticles(publishedOnly = false): Promise<CareerArticleRow[]> {
    const supabase = getSupabaseClient();
    let q = supabase.from("career_articles").select("*").order("created_at", { ascending: false });
    if (publishedOnly) q = q.eq("is_published", true);
    const { data, error } = await q;
    if (error) throw error;
    return (data ?? []) as CareerArticleRow[];
  },

  async saveCareerArticle(
    authorId: string,
    payload: {
      id?: string;
      title: string;
      category: string;
      excerpt: string;
      content: string;
      cover_image_url: string | null;
      is_published: boolean;
    },
  ): Promise<CareerArticleRow> {
    const supabase = getSupabaseClient();
    const slugBase = payload.title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const rec = {
      title: payload.title.trim(),
      category: payload.category,
      excerpt: payload.excerpt.trim(),
      content: payload.content.trim(),
      cover_image_url: payload.cover_image_url?.trim() || null,
      is_published: payload.is_published,
      published_at: payload.is_published ? new Date().toISOString() : null,
      author_id: authorId,
    };
    if (payload.id) {
      const { data, error } = await supabase
        .from("career_articles")
        .update(rec)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as CareerArticleRow;
    }
    const { data, error } = await supabase
      .from("career_articles")
      .insert({ ...rec, slug: `${slugBase || "article"}-${Date.now().toString(36)}` })
      .select("*")
      .single();
    if (error) throw error;
    return data as CareerArticleRow;
  },

  async deleteCareerArticle(id: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("career_articles").delete().eq("id", id);
    if (error) throw error;
  },
};
