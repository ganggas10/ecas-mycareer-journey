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
          avatar_path?: string | null;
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
    };
  };
}
