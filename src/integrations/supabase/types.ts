import type { Json } from "@/types/database";
import type { AppRole, ExperienceLevel, SupportedLanguage } from "@/types/auth";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          username: string | null;
          avatar_url: string | null;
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
        };
        Insert: {
          id: string;
          full_name?: string;
          username?: string | null;
          avatar_url?: string | null;
          date_of_birth?: string | null;
          education_level?: string;
          occupation?: string;
          location?: string;
          bio?: string;
          career_goal?: string;
          experience_level?: ExperienceLevel;
          onboarding_completed?: boolean;
          preferred_language?: SupportedLanguage;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      user_roles: {
        Row: { id: string; user_id: string; role: AppRole; created_at: string };
        Insert: { id?: string; user_id: string; role: AppRole };
        Update: Partial<Database["public"]["Tables"]["user_roles"]["Insert"]>;
        Relationships: [];
      };
      user_interests: {
        Row: { id: string; user_id: string; interest_name: string; created_at: string };
        Insert: { id?: string; user_id: string; interest_name: string };
        Update: Partial<Database["public"]["Tables"]["user_interests"]["Insert"]>;
        Relationships: [];
      };
      assessments: {
        Row: {
          id: string;
          title_id: string;
          title_en: string;
          description_id: string;
          description_en: string;
          category: string;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title_id: string;
          title_en: string;
          description_id?: string;
          description_en?: string;
          category: string;
          is_published?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["assessments"]["Insert"]>;
        Relationships: [];
      };
      assessment_questions: {
        Row: {
          id: string;
          assessment_id: string;
          question_id: string;
          question_en: string;
          question_type: string;
          display_order: number;
          is_required: boolean;
        };
        Insert: {
          id?: string;
          assessment_id: string;
          question_id: string;
          question_en: string;
          question_type?: string;
          display_order?: number;
          is_required?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["assessment_questions"]["Insert"]>;
        Relationships: [];
      };
      assessment_options: {
        Row: {
          id: string;
          question_id: string;
          option_id: string;
          option_en: string;
          score_value: number;
          category: string;
          display_order: number;
        };
        Insert: {
          id?: string;
          question_id: string;
          option_id: string;
          option_en: string;
          score_value?: number;
          category?: string;
          display_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["assessment_options"]["Insert"]>;
        Relationships: [];
      };
      assessment_attempts: {
        Row: {
          id: string;
          user_id: string;
          assessment_id: string;
          status: string;
          started_at: string;
          completed_at: string | null;
          total_score: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          assessment_id: string;
          status?: string;
          completed_at?: string | null;
          total_score?: number;
        };
        Update: Partial<Database["public"]["Tables"]["assessment_attempts"]["Insert"]>;
        Relationships: [];
      };
      assessment_answers: {
        Row: {
          id: string;
          attempt_id: string;
          question_id: string;
          selected_option_id: string | null;
          text_answer: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          question_id: string;
          selected_option_id?: string | null;
          text_answer?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["assessment_answers"]["Insert"]>;
        Relationships: [];
      };
      assessment_results: {
        Row: {
          id: string;
          attempt_id: string;
          user_id: string;
          result_summary_id: string;
          result_summary_en: string;
          strengths: Json;
          improvement_areas: Json;
          career_recommendations: Json;
          skill_scores: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          user_id: string;
          result_summary_id: string;
          result_summary_en: string;
          strengths?: Json;
          improvement_areas?: Json;
          career_recommendations?: Json;
          skill_scores?: Json;
        };
        Update: Partial<Database["public"]["Tables"]["assessment_results"]["Insert"]>;
        Relationships: [];
      };
      career_paths: {
        Row: {
          id: string;
          title_id: string;
          title_en: string;
          description_id: string;
          description_en: string;
          category: string;
          skill_requirements: Json;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title_id: string;
          title_en: string;
          description_id?: string;
          description_en?: string;
          category: string;
          skill_requirements?: Json;
          is_published?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["career_paths"]["Insert"]>;
        Relationships: [];
      };
      user_roadmaps: {
        Row: {
          id: string;
          user_id: string;
          career_path_id: string | null;
          title: string;
          status: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          career_path_id?: string | null;
          title: string;
          status?: string;
        };
        Update: Partial<Database["public"]["Tables"]["user_roadmaps"]["Insert"]>;
        Relationships: [];
      };
      roadmap_milestones: {
        Row: {
          id: string;
          roadmap_id: string;
          title_id: string;
          title_en: string;
          description_id: string;
          description_en: string;
          level: number;
          display_order: number;
          status: string;
          due_date: string | null;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          roadmap_id: string;
          title_id: string;
          title_en: string;
          description_id?: string;
          description_en?: string;
          level: number;
          display_order?: number;
          status?: string;
          due_date?: string | null;
          completed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["roadmap_milestones"]["Insert"]>;
        Relationships: [];
      };
      courses: {
        Row: {
          id: string;
          title_id: string;
          title_en: string;
          description_id: string;
          description_en: string;
          category: string;
          difficulty: string;
          thumbnail_url: string | null;
          instructor_id: string | null;
          is_published: boolean;
          is_free: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title_id: string;
          title_en: string;
          description_id?: string;
          description_en?: string;
          category: string;
          difficulty?: string;
          thumbnail_url?: string | null;
          instructor_id?: string | null;
          is_published?: boolean;
          is_free?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["courses"]["Insert"]>;
        Relationships: [];
      };
      course_modules: {
        Row: {
          id: string;
          course_id: string;
          title_id: string;
          title_en: string;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          title_id: string;
          title_en: string;
          display_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["course_modules"]["Insert"]>;
        Relationships: [];
      };
      lessons: {
        Row: {
          id: string;
          module_id: string;
          title_id: string;
          title_en: string;
          content_id: string;
          content_en: string;
          video_url: string | null;
          duration_minutes: number;
          display_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          module_id: string;
          title_id: string;
          title_en: string;
          content_id?: string;
          content_en?: string;
          video_url?: string | null;
          duration_minutes?: number;
          display_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["lessons"]["Insert"]>;
        Relationships: [];
      };
      enrollments: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          status: string;
          progress_percentage: number;
          enrolled_at: string;
          completed_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          status?: string;
          progress_percentage?: number;
          completed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["enrollments"]["Insert"]>;
        Relationships: [];
      };
      lesson_progress: {
        Row: {
          id: string;
          user_id: string;
          lesson_id: string;
          completed: boolean;
          completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lesson_id: string;
          completed?: boolean;
          completed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["lesson_progress"]["Insert"]>;
        Relationships: [];
      };
      projects: {
        Row: {
          id: string;
          title_id: string;
          title_en: string;
          description_id: string;
          description_en: string;
          category: string;
          difficulty: string;
          project_type: "simulation" | "real_world";
          instructions: Json;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title_id: string;
          title_en: string;
          description_id?: string;
          description_en?: string;
          category: string;
          difficulty?: string;
          project_type?: "simulation" | "real_world";
          instructions?: Json;
          is_published?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["projects"]["Insert"]>;
        Relationships: [];
      };
      project_submissions: {
        Row: {
          id: string;
          project_id: string;
          user_id: string;
          submission_text: string;
          file_urls: Json;
          external_url: string | null;
          status: string;
          feedback: string | null;
          score: number | null;
          submitted_at: string;
          reviewed_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          user_id: string;
          submission_text?: string;
          file_urls?: Json;
          external_url?: string | null;
          status?: string;
          feedback?: string | null;
          score?: number | null;
          reviewed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["project_submissions"]["Insert"]>;
        Relationships: [];
      };
      portfolio_profiles: {
        Row: {
          id: string;
          user_id: string;
          headline: string;
          professional_summary: string;
          public_slug: string | null;
          is_public: boolean;
          contact_email: string | null;
          social_links: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          headline?: string;
          professional_summary?: string;
          public_slug?: string | null;
          is_public?: boolean;
          contact_email?: string | null;
          social_links?: Json;
        };
        Update: Partial<Database["public"]["Tables"]["portfolio_profiles"]["Insert"]>;
        Relationships: [];
      };
      portfolio_items: {
        Row: {
          id: string;
          portfolio_id: string;
          title: string;
          description: string;
          category: string;
          image_url: string | null;
          external_url: string | null;
          skills: Json;
          display_order: number;
          is_public: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          portfolio_id: string;
          title: string;
          description?: string;
          category?: string;
          image_url?: string | null;
          external_url?: string | null;
          skills?: Json;
          display_order?: number;
          is_public?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["portfolio_items"]["Insert"]>;
        Relationships: [];
      };
      certificates: {
        Row: {
          id: string;
          user_id: string;
          course_id: string;
          certificate_number: string;
          issued_at: string;
          verification_code: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id: string;
          certificate_number: string;
          verification_code: string;
        };
        Update: Partial<Database["public"]["Tables"]["certificates"]["Insert"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title_id: string;
          title_en: string;
          message_id: string;
          message_en: string;
          notification_type: string;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title_id: string;
          title_en: string;
          message_id: string;
          message_en: string;
          notification_type?: string;
          is_read?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>;
        Relationships: [];
      };
      subscription_plans: {
        Row: {
          id: string;
          name: string;
          price_monthly: number;
          currency: string;
          features: Json;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          price_monthly?: number;
          currency?: string;
          features?: Json;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["subscription_plans"]["Insert"]>;
        Relationships: [];
      };
      user_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          plan_id: string;
          status: string;
          starts_at: string;
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_id: string;
          status?: string;
          expires_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["user_subscriptions"]["Insert"]>;
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          user_id: string;
          subscription_id: string | null;
          amount: number;
          currency: string;
          payment_status: string;
          provider_reference: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subscription_id?: string | null;
          amount: number;
          currency?: string;
          payment_status?: string;
          provider_reference?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["payments"]["Insert"]>;
        Relationships: [];
      };
      admin_audit_logs: {
        Row: {
          id: string;
          actor_id: string;
          action: string;
          target_table: string;
          target_id: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id: string;
          action: string;
          target_table: string;
          target_id?: string | null;
          metadata?: Json;
        };
        Update: Partial<Database["public"]["Tables"]["admin_audit_logs"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {
      public_portfolios: {
        Row: {
          portfolio_id: string;
          public_slug: string;
          full_name: string;
          avatar_url: string | null;
          location: string | null;
          headline: string;
          professional_summary: string;
          contact_email: string | null;
          social_links: Json;
          updated_at: string;
        };
        Relationships: [];
      };
      public_portfolio_items: {
        Row: {
          id: string;
          portfolio_id: string;
          title: string;
          description: string;
          category: string;
          image_url: string | null;
          external_url: string | null;
          skills: Json;
          display_order: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      has_role: {
        Args: { _user_id: string; _role: string };
        Returns: boolean;
      };
      is_admin: {
        Args: { _user_id: string };
        Returns: boolean;
      };
    };
  };
}
