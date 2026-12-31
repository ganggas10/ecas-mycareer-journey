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
          avatar_path: string | null;
          date_of_birth: string | null;
          education_level: string;
          occupation: string;
          location: string;
          phone: string;
          bio: string;
          career_goal: string;
          experience_level: ExperienceLevel;
          account_status: "active" | "suspended";
          educations: Json;
          experiences: Json;
          skills: Json;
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
          avatar_path?: string | null;
          date_of_birth?: string | null;
          education_level?: string;
          occupation?: string;
          location?: string;
          phone?: string;
          bio?: string;
          career_goal?: string;
          experience_level?: ExperienceLevel;
          account_status?: "active" | "suspended";
          educations?: Json;
          experiences?: Json;
          skills?: Json;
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
          assessment_type: "basic" | "course";
          course_id: string | null;
          passing_score: number;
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
          assessment_type?: "basic" | "course";
          course_id?: string | null;
          passing_score?: number;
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
          is_passed: boolean;
        };
        Insert: {
          id?: string;
          user_id: string;
          assessment_id: string;
          status?: string;
          completed_at?: string | null;
          total_score?: number;
          is_passed?: boolean;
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
          is_completed?: boolean;
          video_completed_at?: string | null;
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
          is_completed?: boolean;
          video_completed_at?: string | null;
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
          company_id: string | null;
          approval_status: "pending" | "approved" | "rejected";
          review_notes: string | null;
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
          company_id?: string | null;
          approval_status?: "pending" | "approved" | "rejected";
          review_notes?: string | null;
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
          open_to_work: boolean;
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
          open_to_work?: boolean;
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
          course_id: string | null;
          assessment_id?: string | null;
          attempt_id?: string | null;
          source_type?: "assessment" | "course";
          score_percentage?: number | null;
          certificate_number: string;
          issued_at: string;
          verification_code: string;
          status?: "active" | "revoked";
          revoked_reason?: string | null;
          revoked_at?: string | null;
          issued_by?: string;
          distinction_label?: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          course_id?: string | null;
          assessment_id?: string | null;
          attempt_id?: string | null;
          source_type?: "assessment" | "course";
          score_percentage?: number | null;
          certificate_number: string;
          verification_code: string;
          status?: "active" | "revoked";
          revoked_reason?: string | null;
          revoked_at?: string | null;
          issued_by?: string;
          distinction_label?: string | null;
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
      xp_rules: {
        Row: {
          id: string;
          activity_code: string;
          category: string;
          activity_name: string;
          activity_name_en: string;
          description: string;
          description_en: string;
          xp_amount: number;
          max_awards: number | null;
          frequency: string;
          requires_approval: boolean;
          action_route: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          activity_code: string;
          category: string;
          activity_name: string;
          activity_name_en?: string;
          description?: string;
          description_en?: string;
          xp_amount: number;
          max_awards?: number | null;
          frequency?: string;
          requires_approval?: boolean;
          action_route?: string;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["xp_rules"]["Insert"]>;
        Relationships: [];
      };
      user_xp_balances: {
        Row: {
          id: string;
          user_id: string;
          total_earned: number;
          available_xp: number;
          redeemed_xp: number;
          current_level: number;
          is_frozen: boolean;
          freeze_reason: string | null;
          show_on_leaderboard: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          total_earned?: number;
          available_xp?: number;
          redeemed_xp?: number;
          current_level?: number;
          is_frozen?: boolean;
          freeze_reason?: string | null;
          show_on_leaderboard?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["user_xp_balances"]["Insert"]>;
        Relationships: [];
      };
      xp_transactions: {
        Row: {
          id: string;
          user_id: string;
          activity_code: string;
          reference_id: string | null;
          transaction_type: string;
          xp_amount: number;
          status: string;
          description: string;
          idempotency_key: string;
          created_at: string;
          approved_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          activity_code: string;
          reference_id?: string | null;
          transaction_type: string;
          xp_amount: number;
          status?: string;
          description?: string;
          idempotency_key: string;
          approved_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["xp_transactions"]["Insert"]>;
        Relationships: [];
      };
      reward_exchange_rates: {
        Row: {
          id: string;
          xp_amount: number;
          rupiah_amount: number;
          effective_from: string;
          effective_until: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          xp_amount: number;
          rupiah_amount: number;
          effective_from?: string;
          effective_until?: string | null;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["reward_exchange_rates"]["Insert"]>;
        Relationships: [];
      };
      reward_settings: {
        Row: {
          id: string;
          setting_key: string;
          min_exchange_xp: number;
          min_withdrawal_amount: number;
          max_daily_withdrawal: number;
          max_monthly_withdrawal: number;
          admin_fee: number;
          estimated_payout_days: string;
          payout_mode: "manual" | "provider_sandbox" | "provider_live";
          require_exchange_approval: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          setting_key?: string;
          min_exchange_xp?: number;
          min_withdrawal_amount?: number;
          max_daily_withdrawal?: number;
          max_monthly_withdrawal?: number;
          admin_fee?: number;
          estimated_payout_days?: string;
          payout_mode?: "manual" | "provider_sandbox" | "provider_live";
          require_exchange_approval?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["reward_settings"]["Insert"]>;
        Relationships: [];
      };
      reward_wallets: {
        Row: {
          id: string;
          user_id: string;
          available_balance: number;
          reserved_balance: number;
          lifetime_earned: number;
          lifetime_withdrawn: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          available_balance?: number;
          reserved_balance?: number;
          lifetime_earned?: number;
          lifetime_withdrawn?: number;
        };
        Update: Partial<Database["public"]["Tables"]["reward_wallets"]["Insert"]>;
        Relationships: [];
      };
      reward_transactions: {
        Row: {
          id: string;
          user_id: string;
          transaction_type: string;
          amount: number;
          xp_spent: number | null;
          exchange_rate_id: string | null;
          rate_xp_snapshot: number | null;
          rate_rupiah_snapshot: number | null;
          reference_id: string | null;
          description: string;
          status: string;
          idempotency_key: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          transaction_type: string;
          amount: number;
          xp_spent?: number | null;
          exchange_rate_id?: string | null;
          rate_xp_snapshot?: number | null;
          rate_rupiah_snapshot?: number | null;
          reference_id?: string | null;
          description?: string;
          status?: string;
          idempotency_key: string;
        };
        Update: Partial<Database["public"]["Tables"]["reward_transactions"]["Insert"]>;
        Relationships: [];
      };
      payout_methods: {
        Row: {
          id: string;
          user_id: string;
          method_type: "ewallet" | "bank";
          provider: "gopay" | "dana" | "ovo" | "shopeepay" | "bank_transfer";
          account_name: string;
          account_number_encrypted: string;
          account_number_masked: string;
          bank_code: string | null;
          is_verified: boolean;
          is_active: boolean;
          is_primary: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          method_type: "ewallet" | "bank";
          provider: "gopay" | "dana" | "ovo" | "shopeepay" | "bank_transfer";
          account_name: string;
          account_number_encrypted: string;
          account_number_masked: string;
          bank_code?: string | null;
          is_verified?: boolean;
          is_active?: boolean;
          is_primary?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["payout_methods"]["Insert"]>;
        Relationships: [];
      };
      withdrawal_requests: {
        Row: {
          id: string;
          user_id: string;
          payout_method_id: string;
          amount: number;
          admin_fee: number;
          net_amount: number;
          status: string;
          reference_number: string | null;
          rejection_reason: string | null;
          idempotency_key: string;
          requested_at: string;
          processed_at: string | null;
          paid_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          payout_method_id: string;
          amount: number;
          admin_fee?: number;
          net_amount: number;
          status?: string;
          reference_number?: string | null;
          rejection_reason?: string | null;
          idempotency_key: string;
        };
        Update: Partial<Database["public"]["Tables"]["withdrawal_requests"]["Insert"]>;
        Relationships: [];
      };
      reward_admin_logs: {
        Row: {
          id: string;
          admin_id: string;
          action: string;
          entity_type: string;
          entity_id: string | null;
          old_value: Json;
          new_value: Json;
          reason: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          admin_id: string;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          old_value?: Json;
          new_value?: Json;
          reason: string;
        };
        Update: Partial<Database["public"]["Tables"]["reward_admin_logs"]["Insert"]>;
        Relationships: [];
      };
      user_badges: {
        Row: {
          id: string;
          user_id: string;
          badge_code: string;
          title_id: string;
          title_en: string;
          description_id: string;
          description_en: string;
          earned_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          badge_code: string;
          title_id: string;
          title_en: string;
          description_id?: string;
          description_en?: string;
        };
        Update: Partial<Database["public"]["Tables"]["user_badges"]["Insert"]>;
        Relationships: [];
      };
      payout_webhook_events: {
        Row: {
          id: string;
          provider: string;
          external_event_id: string;
          withdrawal_request_id: string;
          event_status: string;
          payload: Json;
          processed_at: string;
        };
        Insert: {
          id?: string;
          provider: string;
          external_event_id: string;
          withdrawal_request_id: string;
          event_status: string;
          payload?: Json;
        };
        Update: Partial<Database["public"]["Tables"]["payout_webhook_events"]["Insert"]>;
        Relationships: [];
      };
      user_settings: {
        Row: {
          user_id: string;
          theme_mode: "light" | "dark" | "system";
          font_size: "small" | "normal" | "large";
          accent_color: "blue" | "teal" | "purple" | "navy";
          daily_learning_minutes: number;
          weekly_learning_days: number;
          reminder_time: string;
          target_skills: Json;
          learning_style: "video" | "reading" | "project" | "mixed";
          course_recommendation_mode: "balanced" | "beginner_first" | "career_focused" | "project_heavy";
          roadmap_pace: "relaxed" | "steady" | "intensive";
          roadmap_auto_sync: boolean;
          notification_preferences: Json;
          notification_frequency: "instant" | "daily_digest" | "weekly_digest";
          quiet_hours_enabled: boolean;
          quiet_hours_start: string;
          quiet_hours_end: string;
          login_activity_alerts: boolean;
          profile_visibility: "public" | "members_only" | "private";
          xp_visibility: boolean;
          community_profile_visibility: boolean;
          mentor_data_access: "none" | "summary_only" | "full_progress";
          high_contrast: boolean;
          reduce_motion: boolean;
          keyboard_focus_enhanced: boolean;
          screen_reader_hints: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme_mode?: "light" | "dark" | "system";
          font_size?: "small" | "normal" | "large";
          accent_color?: "blue" | "teal" | "purple" | "navy";
          daily_learning_minutes?: number;
          weekly_learning_days?: number;
          reminder_time?: string;
          target_skills?: Json;
          learning_style?: "video" | "reading" | "project" | "mixed";
          course_recommendation_mode?: "balanced" | "beginner_first" | "career_focused" | "project_heavy";
          roadmap_pace?: "relaxed" | "steady" | "intensive";
          roadmap_auto_sync?: boolean;
          notification_preferences?: Json;
          notification_frequency?: "instant" | "daily_digest" | "weekly_digest";
          quiet_hours_enabled?: boolean;
          quiet_hours_start?: string;
          quiet_hours_end?: string;
          login_activity_alerts?: boolean;
          profile_visibility?: "public" | "members_only" | "private";
          xp_visibility?: boolean;
          community_profile_visibility?: boolean;
          mentor_data_access?: "none" | "summary_only" | "full_progress";
          high_contrast?: boolean;
          reduce_motion?: boolean;
          keyboard_focus_enhanced?: boolean;
          screen_reader_hints?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["user_settings"]["Insert"]>;
        Relationships: [];
      };
      user_login_activities: {
        Row: {
          id: string;
          user_id: string;
          device_label: string;
          browser: string;
          os: string;
          session_fingerprint: string;
          is_active: boolean;
          logged_in_at: string;
          last_seen_at: string;
          revoked_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          device_label?: string;
          browser?: string;
          os?: string;
          session_fingerprint: string;
          is_active?: boolean;
          revoked_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["user_login_activities"]["Insert"]>;
        Relationships: [];
      };
      support_tickets: {
        Row: {
          id: string;
          user_id: string;
          ticket_type: "support" | "bug_report" | "feedback";
          subject: string;
          message: string;
          status: "open" | "in_progress" | "resolved" | "closed";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          ticket_type: "support" | "bug_report" | "feedback";
          subject: string;
          message: string;
          status?: "open" | "in_progress" | "resolved" | "closed";
        };
        Update: Partial<Database["public"]["Tables"]["support_tickets"]["Insert"]>;
        Relationships: [];
      };
      account_deletion_requests: {
        Row: {
          id: string;
          user_id: string;
          reason: string;
          status: "pending" | "cancelled" | "processed";
          requested_at: string;
          cancelled_at: string | null;
          processed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          reason: string;
          status?: "pending" | "cancelled" | "processed";
          cancelled_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["account_deletion_requests"]["Insert"]>;
        Relationships: [];
      };
      companies: {
        Row: {
          id: string;
          owner_user_id: string;
          name: string;
          slug: string;
          tagline: string;
          description: string;
          industry: string;
          company_size: "1-10" | "11-50" | "51-200" | "201-500" | "500+";
          location: string;
          phone: string;
          address: string;
          website_url: string | null;
          contact_email: string;
          logo_url: string | null;
          verification_document_url: string | null;
          verification_status: "pending" | "verified" | "rejected" | "needs_revision" | "suspended";
          verification_notes: string | null;
          is_active: boolean;
          verified_by: string | null;
          verified_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_user_id: string;
          name: string;
          slug: string;
          tagline?: string;
          description?: string;
          industry?: string;
          company_size?: "1-10" | "11-50" | "51-200" | "201-500" | "500+";
          location?: string;
          phone?: string;
          address?: string;
          website_url?: string | null;
          contact_email?: string;
          logo_url?: string | null;
          verification_document_url?: string | null;
          verification_status?: "pending" | "verified" | "rejected" | "needs_revision" | "suspended";
          verification_notes?: string | null;
          is_active?: boolean;
          verified_by?: string | null;
          verified_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["companies"]["Insert"]>;
        Relationships: [];
      };
      job_postings: {
        Row: {
          id: string;
          company_id: string;
          career_path_id: string | null;
          category: string;
          title: string;
          description: string;
          requirements: Json;
          responsibilities: Json;
          skills: Json;
          min_education: string;
          experience_required: string;
          employment_type: "full_time" | "part_time" | "internship" | "freelance" | "contract";
          work_mode: "onsite" | "hybrid" | "remote";
          location: string;
          salary_min: number | null;
          salary_max: number | null;
          currency: string;
          recommended_min_level: number;
          beginner_friendly: boolean;
          status: "draft" | "open" | "closed";
          moderation_status: "pending" | "approved" | "rejected";
          moderation_notes: string | null;
          application_deadline: string | null;
          expires_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          career_path_id?: string | null;
          category?: string;
          title: string;
          description?: string;
          requirements?: Json;
          responsibilities?: Json;
          skills?: Json;
          min_education?: string;
          experience_required?: string;
          employment_type?: "full_time" | "part_time" | "internship" | "freelance" | "contract";
          work_mode?: "onsite" | "hybrid" | "remote";
          location?: string;
          salary_min?: number | null;
          salary_max?: number | null;
          currency?: string;
          recommended_min_level?: number;
          beginner_friendly?: boolean;
          status?: "draft" | "open" | "closed";
          moderation_status?: "pending" | "approved" | "rejected";
          moderation_notes?: string | null;
          application_deadline?: string | null;
          expires_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["job_postings"]["Insert"]>;
        Relationships: [];
      };
      job_applications: {
        Row: {
          id: string;
          job_id: string;
          company_id: string;
          user_id: string;
          cover_note: string;
          portfolio_slug_snapshot: string | null;
          resume_url: string | null;
          status:
            | "submitted"
            | "reviewed"
            | "shortlisted"
            | "interview"
            | "offered"
            | "rejected"
            | "withdrawn";
          company_notes: string | null;
          interview_scheduled_at: string | null;
          interview_link: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          job_id: string;
          company_id: string;
          user_id: string;
          cover_note?: string;
          portfolio_slug_snapshot?: string | null;
          resume_url?: string | null;
          status?:
            | "submitted"
            | "reviewed"
            | "shortlisted"
            | "interview"
            | "offered"
            | "rejected"
            | "withdrawn";
          company_notes?: string | null;
          interview_scheduled_at?: string | null;
          interview_link?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["job_applications"]["Insert"]>;
        Relationships: [];
      };
      talent_invitations: {
        Row: {
          id: string;
          company_id: string;
          candidate_user_id: string;
          job_id: string | null;
          message: string;
          status: "pending" | "accepted" | "declined";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          candidate_user_id: string;
          job_id?: string | null;
          message: string;
          status?: "pending" | "accepted" | "declined";
        };
        Update: Partial<Database["public"]["Tables"]["talent_invitations"]["Insert"]>;
        Relationships: [];
      };
      company_reports: {
        Row: {
          id: string;
          reporter_user_id: string;
          company_id: string | null;
          job_id: string | null;
          reason: string;
          details: string;
          status: "open" | "reviewing" | "resolved" | "dismissed";
          admin_notes: string | null;
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          reporter_user_id: string;
          company_id?: string | null;
          job_id?: string | null;
          reason: string;
          details?: string;
          status?: "open" | "reviewing" | "resolved" | "dismissed";
          admin_notes?: string | null;
          resolved_by?: string | null;
          resolved_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["company_reports"]["Insert"]>;
        Relationships: [];
      };
      job_application_history: {
        Row: {
          id: string;
          application_id: string;
          previous_status: string | null;
          new_status: string;
          changed_by: string | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          application_id: string;
          previous_status?: string | null;
          new_status: string;
          changed_by?: string | null;
          notes?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["job_application_history"]["Insert"]>;
        Relationships: [];
      };
      company_interviews: {
        Row: {
          id: string;
          application_id: string;
          company_id: string;
          candidate_user_id: string;
          job_id: string;
          scheduled_at: string;
          interview_mode: "online" | "offline";
          meeting_link_or_location: string;
          notes: string | null;
          status: "scheduled" | "rescheduled" | "completed" | "cancelled";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          application_id: string;
          company_id: string;
          candidate_user_id: string;
          job_id: string;
          scheduled_at: string;
          interview_mode?: "online" | "offline";
          meeting_link_or_location?: string;
          notes?: string | null;
          status?: "scheduled" | "rescheduled" | "completed" | "cancelled";
        };
        Update: Partial<Database["public"]["Tables"]["company_interviews"]["Insert"]>;
        Relationships: [];
      };
      company_favorite_talents: {
        Row: {
          id: string;
          company_id: string;
          candidate_user_id: string;
          notes: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_id: string;
          candidate_user_id: string;
          notes?: string;
        };
        Update: Partial<Database["public"]["Tables"]["company_favorite_talents"]["Insert"]>;
        Relationships: [];
      };
      saved_jobs: {
        Row: {
          id: string;
          user_id: string;
          job_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          job_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["saved_jobs"]["Insert"]>;
        Relationships: [];
      };
      career_recommendation_rules: {
        Row: {
          id: string;
          assessment_category:
            | "personality"
            | "interest"
            | "talent"
            | "basic_skills"
            | "digital_literacy"
            | "career_aptitude"
            | "entrepreneurship";
          dimension_key: string;
          min_score: number;
          career_path_id: string;
          recommended_course_ids: Json;
          recommendation_note_id: string;
          recommendation_note_en: string;
          priority: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          assessment_category:
            | "personality"
            | "interest"
            | "talent"
            | "basic_skills"
            | "digital_literacy"
            | "career_aptitude"
            | "entrepreneurship";
          dimension_key?: string;
          min_score?: number;
          career_path_id: string;
          recommended_course_ids?: Json;
          recommendation_note_id?: string;
          recommendation_note_en?: string;
          priority?: number;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["career_recommendation_rules"]["Insert"]>;
        Relationships: [];
      };
      roadmap_template_stages: {
        Row: {
          id: string;
          career_path_id: string;
          level: number;
          display_order: number;
          title_id: string;
          title_en: string;
          description_id: string;
          description_en: string;
          required_skills: Json;
          recommended_course_id: string | null;
          recommended_project_id: string | null;
          completion_requirement: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          career_path_id: string;
          level: number;
          display_order?: number;
          title_id: string;
          title_en: string;
          description_id?: string;
          description_en?: string;
          required_skills?: Json;
          recommended_course_id?: string | null;
          recommended_project_id?: string | null;
          completion_requirement?: string;
        };
        Update: Partial<Database["public"]["Tables"]["roadmap_template_stages"]["Insert"]>;
        Relationships: [];
      };
      course_quizzes: {
        Row: {
          id: string;
          course_id: string;
          title_id: string;
          title_en: string;
          description_id: string;
          description_en: string;
          passing_score: number;
          xp_reward: number;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          title_id: string;
          title_en: string;
          description_id?: string;
          description_en?: string;
          passing_score?: number;
          xp_reward?: number;
          is_published?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["course_quizzes"]["Insert"]>;
        Relationships: [];
      };
      quiz_questions: {
        Row: {
          id: string;
          quiz_id: string;
          question_id: string;
          question_en: string;
          options: Json;
          correct_option_key: string;
          display_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          quiz_id: string;
          question_id: string;
          question_en: string;
          options?: Json;
          correct_option_key: string;
          display_order?: number;
        };
        Update: Partial<Database["public"]["Tables"]["quiz_questions"]["Insert"]>;
        Relationships: [];
      };
      quiz_attempts: {
        Row: {
          id: string;
          quiz_id: string;
          user_id: string;
          answers: Json;
          score: number;
          passed: boolean;
          completed_at: string;
        };
        Insert: {
          id?: string;
          quiz_id: string;
          user_id: string;
          answers?: Json;
          score?: number;
          passed?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["quiz_attempts"]["Insert"]>;
        Relationships: [];
      };
      communities: {
        Row: {
          id: string;
          name: string;
          slug: string;
          category: string;
          description: string;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          category?: string;
          description?: string;
          is_active?: boolean;
          created_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["communities"]["Insert"]>;
        Relationships: [];
      };
      community_members: {
        Row: {
          id: string;
          community_id: string;
          user_id: string;
          joined_at: string;
        };
        Insert: {
          id?: string;
          community_id: string;
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["community_members"]["Insert"]>;
        Relationships: [];
      };
      community_posts: {
        Row: {
          id: string;
          community_id: string;
          author_user_id: string;
          title: string;
          content: string;
          is_hidden: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          community_id: string;
          author_user_id: string;
          title: string;
          content: string;
          is_hidden?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["community_posts"]["Insert"]>;
        Relationships: [];
      };
      community_comments: {
        Row: {
          id: string;
          post_id: string;
          author_user_id: string;
          content: string;
          is_hidden: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          post_id: string;
          author_user_id: string;
          content: string;
          is_hidden?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["community_comments"]["Insert"]>;
        Relationships: [];
      };
      mentors: {
        Row: {
          id: string;
          user_id: string | null;
          full_name: string;
          title: string;
          company: string;
          expertise: Json;
          bio: string;
          session_info: string;
          contact_url: string | null;
          is_verified: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          full_name: string;
          title?: string;
          company?: string;
          expertise?: Json;
          bio?: string;
          session_info?: string;
          contact_url?: string | null;
          is_verified?: boolean;
          is_active?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["mentors"]["Insert"]>;
        Relationships: [];
      };
      career_articles: {
        Row: {
          id: string;
          title: string;
          slug: string;
          category: string;
          excerpt: string;
          content: string;
          cover_image_url: string | null;
          is_published: boolean;
          author_id: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          category?: string;
          excerpt?: string;
          content?: string;
          cover_image_url?: string | null;
          is_published?: boolean;
          author_id?: string | null;
          published_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["career_articles"]["Insert"]>;
        Relationships: [];
      };
      seasonal_settings: {
        Row: {
          id: string;
          setting_key: string;
          is_enabled: boolean;
          activation_mode: "manual" | "auto";
          theme_type: "christmas" | "new_year" | "christmas_new_year";
          animation_intensity: "low" | "medium" | "high";
          enable_snowfall: boolean;
          enable_christmas_tree: boolean;
          enable_santa_claus: boolean;
          enable_christmas_decorations: boolean;
          enable_christmas_lights: boolean;
          enable_new_year_fireworks: boolean;
          enable_new_year_confetti: boolean;
          enable_sparkle_effect: boolean;
          enable_new_year_banner: boolean;
          start_date: string | null;
          end_date: string | null;
          timezone: string;
          snow_intensity: number;
          snowflake_size: number;
          animation_speed: number;
          rotation_speed: number;
          glow_intensity: number;
          particle_count: number;
          firework_intensity: number;
          confetti_intensity: number;
          santa_frequency: number;
          new_year_text: string;
          new_year_year: number;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          setting_key?: string;
          is_enabled?: boolean;
          activation_mode?: "manual" | "auto";
          theme_type?: "christmas" | "new_year" | "christmas_new_year";
          animation_intensity?: "low" | "medium" | "high";
          enable_snowfall?: boolean;
          enable_christmas_tree?: boolean;
          enable_santa_claus?: boolean;
          enable_christmas_decorations?: boolean;
          enable_christmas_lights?: boolean;
          enable_new_year_fireworks?: boolean;
          enable_new_year_confetti?: boolean;
          enable_sparkle_effect?: boolean;
          enable_new_year_banner?: boolean;
          start_date?: string | null;
          end_date?: string | null;
          timezone?: string;
          snow_intensity?: number;
          snowflake_size?: number;
          animation_speed?: number;
          rotation_speed?: number;
          glow_intensity?: number;
          particle_count?: number;
          firework_intensity?: number;
          confetti_intensity?: number;
          santa_frequency?: number;
          new_year_text?: string;
          new_year_year?: number;
          updated_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["seasonal_settings"]["Insert"]>;
        Relationships: [];
      };
      auth_security_events: {
        Row: {
          id: string;
          fingerprint: string;
          email_hash: string | null;
          action: "login" | "register" | "forgot_password";
          reason: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          fingerprint: string;
          email_hash?: string | null;
          action: "login" | "register" | "forgot_password";
          reason: string;
        };
        Update: Partial<Database["public"]["Tables"]["auth_security_events"]["Insert"]>;
        Relationships: [];
      };
      chat_threads: {
        Row: {
          id: string;
          thread_type: "recruitment" | "mentoring";
          application_id: string | null;
          company_id: string | null;
          mentor_id: string | null;
          user_id: string;
          counterpart_user_id: string;
          subject: string;
          last_message_preview: string;
          last_message_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          thread_type: "recruitment" | "mentoring";
          application_id?: string | null;
          company_id?: string | null;
          mentor_id?: string | null;
          user_id: string;
          counterpart_user_id: string;
          subject?: string;
          last_message_preview?: string;
          last_message_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["chat_threads"]["Insert"]>;
        Relationships: [];
      };
      chat_messages: {
        Row: {
          id: string;
          thread_id: string;
          sender_id: string;
          sender_role: "user" | "company" | "admin" | "mentor";
          body: string;
          is_read: boolean;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          sender_id: string;
          sender_role: "user" | "company" | "admin" | "mentor";
          body: string;
          is_read?: boolean;
          read_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["chat_messages"]["Insert"]>;
        Relationships: [];
      };
      user_resumes: {
        Row: {
          id: string;
          user_id: string;
          share_token: string;
          is_shareable: boolean;
          template: "ats_classic" | "modern_executive" | "tech_clean";
          full_name_override: string;
          headline: string;
          summary: string;
          email_display: string;
          phone: string;
          location: string;
          linkedin_url: string;
          github_url: string;
          website_url: string;
          show_education: boolean;
          show_experience: boolean;
          show_skills: boolean;
          show_projects: boolean;
          show_certificates: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          share_token?: string;
          is_shareable?: boolean;
          template?: "ats_classic" | "modern_executive" | "tech_clean";
          full_name_override?: string;
          headline?: string;
          summary?: string;
          email_display?: string;
          phone?: string;
          location?: string;
          linkedin_url?: string;
          github_url?: string;
          website_url?: string;
          show_education?: boolean;
          show_experience?: boolean;
          show_skills?: boolean;
          show_projects?: boolean;
          show_certificates?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["user_resumes"]["Insert"]>;
        Relationships: [];
      };
      user_calendar_events: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          description: string;
          event_type: "interview" | "mentoring" | "project_deadline" | "learning" | "custom";
          start_at: string;
          end_at: string | null;
          location_or_link: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          description?: string;
          event_type?: "interview" | "mentoring" | "project_deadline" | "learning" | "custom";
          start_at: string;
          end_at?: string | null;
          location_or_link?: string;
        };
        Update: Partial<Database["public"]["Tables"]["user_calendar_events"]["Insert"]>;
        Relationships: [];
      };
      contact_messages: {
        Row: {
          id: string;
          user_id: string | null;
          name: string;
          email: string;
          subject: string;
          message: string;
          status: "new" | "in_progress" | "resolved";
          admin_notes: string;
          handled_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name: string;
          email: string;
          subject: string;
          message: string;
          status?: "new" | "in_progress" | "resolved";
          admin_notes?: string;
          handled_by?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["contact_messages"]["Insert"]>;
        Relationships: [];
      };
      user_learning_streaks: {
        Row: {
          user_id: string;
          current_streak: number;
          longest_streak: number;
          total_active_days: number;
          last_activity_date: string | null;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          current_streak?: number;
          longest_streak?: number;
          total_active_days?: number;
          last_activity_date?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["user_learning_streaks"]["Insert"]>;
        Relationships: [];
      };
      weekly_quest_claims: {
        Row: {
          id: string;
          user_id: string;
          week_key: string;
          quest_code: string;
          xp_awarded: number;
          claimed_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          week_key: string;
          quest_code: string;
          xp_awarded?: number;
        };
        Update: Partial<Database["public"]["Tables"]["weekly_quest_claims"]["Insert"]>;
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
      claim_verified_activity_xp: {
        Args: { _activity_code: string; _reference_id?: string | null };
        Returns: Json;
      };
      exchange_xp_to_rupiah: {
        Args: { _xp_to_exchange: number; _idempotency_key: string };
        Returns: Json;
      };
      save_payout_method: {
        Args: {
          _method_type: string;
          _provider: string;
          _account_name: string;
          _account_number: string;
          _bank_code?: string | null;
        };
        Returns: Database["public"]["Tables"]["payout_methods"]["Row"];
      };
      request_reward_withdrawal: {
        Args: { _payout_method_id: string; _amount: number; _idempotency_key: string };
        Returns: Json;
      };
      admin_process_withdrawal: {
        Args: {
          _withdrawal_id: string;
          _new_status: string;
          _reference_number?: string | null;
          _reason?: string | null;
        };
        Returns: Json;
      };
      process_payout_webhook: {
        Args: {
          _provider: string;
          _external_event_id: string;
          _withdrawal_id: string;
          _event_status: string;
          _reference_number?: string | null;
          _payload?: Json;
        };
        Returns: Json;
      };
      admin_adjust_xp: {
        Args: { _target_user_id: string; _xp_delta: number; _reason: string };
        Returns: Json;
      };
      admin_set_reward_freeze: {
        Args: { _target_user_id: string; _is_frozen: boolean; _reason: string };
        Returns: undefined;
      };
      get_xp_leaderboard: {
        Args: { _period?: string; _limit?: number };
        Returns: Array<{
          rank_position: number;
          display_name: string;
          avatar_url: string | null;
          current_level: number;
          period_xp: number;
          is_current_user: boolean;
        }>;
      };
      set_primary_payout_method: {
        Args: { _payout_method_id: string };
        Returns: undefined;
      };
      update_payout_method: {
        Args: {
          _payout_method_id: string;
          _account_name: string;
          _account_number?: string | null;
          _bank_code?: string | null;
        };
        Returns: Database["public"]["Tables"]["payout_methods"]["Row"];
      };
      log_user_login_activity: {
        Args: {
          _device_label: string;
          _browser: string;
          _os: string;
          _session_fingerprint: string;
        };
        Returns: string;
      };
      register_company_account: {
        Args: {
          _name: string;
          _industry?: string;
          _company_size?: string;
          _location?: string;
          _website_url?: string | null;
          _contact_email?: string;
          _description?: string;
          _tagline?: string;
          _verification_document_url?: string | null;
        };
        Returns: Database["public"]["Tables"]["companies"]["Row"];
      };
      admin_verify_company: {
        Args: {
          _company_id: string;
          _status: string;
          _notes?: string | null;
          _is_active?: boolean | null;
        };
        Returns: Database["public"]["Tables"]["companies"]["Row"];
      };
      admin_moderate_job: {
        Args: {
          _job_id: string;
          _moderation_status: string;
          _notes?: string | null;
        };
        Returns: Database["public"]["Tables"]["job_postings"]["Row"];
      };
      admin_moderate_company_project: {
        Args: {
          _project_id: string;
          _approval_status: string;
          _review_notes?: string | null;
        };
        Returns: Database["public"]["Tables"]["projects"]["Row"];
      };
      submit_job_application: {
        Args: {
          _job_id: string;
          _cover_note?: string;
          _resume_url?: string | null;
        };
        Returns: Database["public"]["Tables"]["job_applications"]["Row"];
      };
      company_update_application_status: {
        Args: {
          _application_id: string;
          _status: string;
          _company_notes?: string | null;
          _interview_scheduled_at?: string | null;
          _interview_link?: string | null;
        };
        Returns: Database["public"]["Tables"]["job_applications"]["Row"];
      };
      company_get_applicant_verified_summary: {
        Args: {
          _application_id: string;
        };
        Returns: Json;
      };
      company_search_open_talents: {
        Args: {
          _search?: string;
          _skill?: string;
          _location?: string;
          _limit?: number;
        };
        Returns: Array<{
          candidate_user_id: string;
          full_name: string;
          avatar_url: string | null;
          location: string;
          education_level: string;
          experience_level: string;
          public_slug: string;
          headline: string;
          professional_summary: string;
          skills: Json;
          approved_projects_count: number;
          verified_certificates_count: number;
        }>;
      };
      company_send_talent_invitation: {
        Args: {
          _candidate_user_id: string;
          _message: string;
          _job_id?: string | null;
        };
        Returns: Database["public"]["Tables"]["talent_invitations"]["Row"];
      };
      user_respond_talent_invitation: {
        Args: {
          _invitation_id: string;
          _status: string;
        };
        Returns: Database["public"]["Tables"]["talent_invitations"]["Row"];
      };
      verify_certificate_code: {
        Args: {
          _verification_code: string;
        };
        Returns: Json;
      };
      admin_set_user_role: {
        Args: {
          _target_user_id: string;
          _new_role: string;
        };
        Returns: Database["public"]["Tables"]["user_roles"]["Row"];
      };
      admin_get_dashboard_analytics: {
        Args: Record<string, never>;
        Returns: Json;
      };
      admin_get_user_full_detail: {
        Args: {
          _target_user_id: string;
        };
        Returns: Json;
      };
      admin_set_account_status: {
        Args: {
          _target_user_id: string;
          _status: string;
        };
        Returns: Database["public"]["Tables"]["profiles"]["Row"];
      };
      company_schedule_interview: {
        Args: {
          _application_id: string;
          _scheduled_at: string;
          _interview_mode?: string;
          _meeting_link_or_location?: string;
          _notes?: string | null;
          _interview_id?: string | null;
          _status?: string;
        };
        Returns: Database["public"]["Tables"]["company_interviews"]["Row"];
      };
      check_auth_bot_guard: {
        Args: {
          _fingerprint: string;
          _email_hash?: string | null;
          _action?: string;
        };
        Returns: Json;
      };
      report_auth_bot_block: {
        Args: {
          _fingerprint: string;
          _email_hash?: string | null;
          _action?: string;
          _reason?: string;
        };
        Returns: Json;
      };
      claim_course_certificate: {
        Args: {
          _course_id: string;
        };
        Returns: Json;
      };
      claim_assessment_certificate: {
        Args: {
          _attempt_id: string;
        };
        Returns: Json;
      };
      issue_course_assessment_certificate: {
        Args: {
          _attempt_id: string;
        };
        Returns: Json;
      };
      public_verify_certificate: {
        Args: {
          _code: string;
        };
        Returns: Json;
      };
      admin_list_certificates: {
        Args: Record<string, never>;
        Returns: Array<{
          id: string;
          user_id: string;
          holder_name: string;
          source_type: string;
          course_id: string | null;
          assessment_id: string | null;
          score_percentage: number | null;
          course_title_id: string;
          course_title_en: string;
          certificate_number: string;
          verification_code: string;
          issued_at: string;
          status: string;
          revoked_reason: string | null;
          issued_by: string;
        }>;
      };
      admin_manage_certificate: {
        Args: {
          _action: string;
          _user_id?: string | null;
          _course_id?: string | null;
          _certificate_id?: string | null;
          _reason?: string | null;
        };
        Returns: Json;
      };
      open_recruitment_chat: {
        Args: {
          _application_id: string;
        };
        Returns: string;
      };
      open_mentoring_chat: {
        Args: {
          _mentor_id: string;
        };
        Returns: string;
      };
      send_chat_message: {
        Args: {
          _thread_id: string;
          _body: string;
        };
        Returns: Json;
      };
      mark_chat_thread_read: {
        Args: {
          _thread_id: string;
        };
        Returns: number;
      };
      list_my_chat_threads: {
        Args: Record<string, never>;
        Returns: Array<{
          id: string;
          thread_type: string;
          application_id: string | null;
          company_id: string | null;
          mentor_id: string | null;
          user_id: string;
          counterpart_user_id: string;
          subject: string;
          last_message_preview: string;
          last_message_at: string;
          created_at: string;
          counterpart_name: string;
          counterpart_subtitle: string;
          counterpart_avatar_url: string | null;
          application_status: string | null;
          unread_count: number;
        }>;
      };
      get_shared_resume: {
        Args: { _share_token: string };
        Returns: Json;
      };
      get_public_portfolio_certificates: {
        Args: { _slug: string };
        Returns: Json;
      };
      submit_contact_message: {
        Args: { _name: string; _email: string; _subject: string; _message: string };
        Returns: string;
      };
      admin_get_security_monitor: {
        Args: Record<string, never>;
        Returns: Json;
      };
      admin_unblock_bot_fingerprint: {
        Args: { _fingerprint: string };
        Returns: number;
      };
      record_daily_learning_checkin: {
        Args: Record<string, never>;
        Returns: Json;
      };
      get_my_streak_and_quests: {
        Args: Record<string, never>;
        Returns: Json;
      };
      claim_weekly_quest: {
        Args: { _quest_code: string };
        Returns: Json;
      };
    };
  };
}
