export type AppRole = "user" | "mentor" | "instructor" | "admin";

export type SupportedLanguage = "id" | "en";

export type ExperienceLevel = "no_experience" | "beginner" | "intermediate" | "experienced";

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
  bio: string;
  career_goal: string;
  experience_level: ExperienceLevel;
  onboarding_completed: boolean;
  preferred_language: SupportedLanguage;
  created_at: string;
  updated_at: string;
}

export interface AuthState {
  userId: string | null;
  email: string | null;
  profile: UserProfile | null;
  roles: AppRole[];
  isAdmin: boolean;
  isLoading: boolean;
  isSupabaseReady: boolean;
}
