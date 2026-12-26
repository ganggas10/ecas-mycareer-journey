export type MilestoneStatus = "not_started" | "in_progress" | "completed";

export interface CareerPathRecord {
  id: string;
  title_id: string;
  title_en: string;
  description_id: string;
  description_en: string;
  category: string;
  skill_requirements: string[];
  is_published: boolean;
}

export interface RoadmapMilestoneRecord {
  id: string;
  roadmap_id: string;
  title_id: string;
  title_en: string;
  description_id: string;
  description_en: string;
  level: number;
  display_order: number;
  status: MilestoneStatus;
  due_date: string | null;
  completed_at: string | null;
}

export interface CourseRecord {
  id: string;
  title_id: string;
  title_en: string;
  description_id: string;
  description_en: string;
  category: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  thumbnail_url: string | null;
  instructor_id: string | null;
  is_published: boolean;
  is_free: boolean;
  created_at: string;
}
