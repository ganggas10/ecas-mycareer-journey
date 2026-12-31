import type { Json } from "@/types/database";

export type AppRole = "user" | "mentor" | "instructor" | "company" | "admin";

export type SupportedLanguage = "id" | "en";

export type ExperienceLevel = "no_experience" | "beginner" | "intermediate" | "experienced";

export interface ProfileEducationItem {
  school: string;
  degree: string;
  field: string;
  year: string;
}

export interface ProfileExperienceItem {
  title: string;
  company: string;
  period: string;
  description: string;
}

export interface UserProfile {
  id: string;
  full_name: string;
  username: string | null;
  avatar_url: string | null;
  avatar_path?: string | null;
  date_of_birth: string | null;
  education_level: string;
  occupation: string;
  location: string;
  phone?: string;
  bio: string;
  career_goal: string;
  experience_level: ExperienceLevel;
  account_status?: "active" | "suspended";
  educations?: Json;
  experiences?: Json;
  skills?: Json;
  onboarding_completed: boolean;
  preferred_language: SupportedLanguage;
  created_at: string;
  updated_at: string;
}

export interface AuthState {
  userId: string | null;
  email: string | null;
  profile: UserProfile | null;
  primaryRole: AppRole;
  roles: AppRole[];
  isAdmin: boolean;
  isCompany: boolean;
  isLoading: boolean;
  isSupabaseReady: boolean;
}
