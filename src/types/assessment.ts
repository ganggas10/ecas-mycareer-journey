export type AssessmentCategory =
  | "personality"
  | "interest"
  | "talent"
  | "basic_skills"
  | "digital_literacy"
  | "career_aptitude"
  | "entrepreneurship";

export type AssessmentType = "basic" | "course";

export type QuestionType = "single_choice" | "multiple_choice" | "likert";

export interface AssessmentRecord {
  id: string;
  title_id: string;
  title_en: string;
  description_id: string;
  description_en: string;
  category: AssessmentCategory;
  assessment_type: AssessmentType;
  course_id: string | null;
  passing_score: number;
  is_published: boolean;
  created_at: string;
  question_count?: number;
  course_title_id?: string | null;
  course_title_en?: string | null;
}

export interface AssessmentOptionRecord {
  id: string;
  question_id: string;
  option_id: string;
  option_en: string;
  score_value: number;
  category: string;
  display_order: number;
}

export interface AssessmentQuestionWithOptions {
  id: string;
  assessment_id: string;
  question_id: string;
  question_en: string;
  question_type: QuestionType;
  display_order: number;
  is_required: boolean;
  options: AssessmentOptionRecord[];
}

export interface AssessmentAttemptRecord {
  id: string;
  user_id: string;
  assessment_id: string;
  status: "in_progress" | "completed" | "abandoned";
  started_at: string;
  completed_at: string | null;
  total_score: number;
  is_passed: boolean;
}

export interface AssessmentResultRecord {
  id: string;
  attempt_id: string;
  user_id: string;
  result_summary_id: string;
  result_summary_en: string;
  strengths: string[];
  improvement_areas: string[];
  career_recommendations: string[];
  skill_scores: Record<string, number>;
  created_at: string;
}
