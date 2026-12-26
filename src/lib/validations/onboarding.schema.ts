import { z } from "zod";
import type { TFunction } from "i18next";

export function createOnboardingStep1Schema(t: TFunction) {
  return z.object({
    full_name: z.string().trim().min(2, t("validation.nameMin")),
    date_of_birth: z.string().optional().default(""),
    education_level: z.string().trim().min(1, t("validation.required")),
    occupation: z.string().trim().min(2, t("validation.required")),
    location: z.string().trim().min(2, t("validation.required")),
  });
}

export const INTEREST_KEYS = [
  "technology",
  "design",
  "marketing",
  "business",
  "finance",
  "communication",
  "education",
  "other",
] as const;

export const GOAL_KEYS = [
  "find_job",
  "build_portfolio",
  "become_freelancer",
  "start_business",
  "improve_skills",
  "increase_income",
] as const;

export const EXPERIENCE_KEYS = [
  "no_experience",
  "beginner",
  "intermediate",
  "experienced",
] as const;

export const HOURS_KEYS = ["2_4", "5_8", "9_15", "15_plus"] as const;
export const LEARNING_STYLE_KEYS = [
  "hands_on",
  "structured_reading",
  "visual_video",
  "mentored",
] as const;
