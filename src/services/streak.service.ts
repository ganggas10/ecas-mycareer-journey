import { getSupabaseClient } from "@/integrations/supabase/client";

export interface LearningStreakInfo {
  current_streak: number;
  longest_streak: number;
  total_active_days: number;
  checked_in_today: boolean;
  last_activity_date: string | null;
}

export interface WeeklyQuestItem {
  code: "weekly_lessons_3" | "weekly_assessment_1" | "weekly_project_1" | "weekly_job_apply_1";
  progress: number;
  target: number;
  xp_reward: number;
  claimed: boolean;
}

export interface StreakAndQuestsData {
  week_key: string;
  streak: LearningStreakInfo;
  quests: WeeklyQuestItem[];
}

export const streakService = {
  async getMyStreakAndQuests(): Promise<StreakAndQuestsData> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("get_my_streak_and_quests");
    if (error) throw error;
    return data as unknown as StreakAndQuestsData;
  },

  async recordDailyCheckin(): Promise<{
    checked_in_today: boolean;
    awarded_xp: number;
    current_streak: number;
    longest_streak: number;
  }> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("record_daily_learning_checkin");
    if (error) throw error;
    return data as unknown as {
      checked_in_today: boolean;
      awarded_xp: number;
      current_streak: number;
      longest_streak: number;
    };
  },

  async claimWeeklyQuest(
    questCode: WeeklyQuestItem["code"],
  ): Promise<{ awarded: boolean; xp_amount: number; week_key: string }> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("claim_weekly_quest", {
      _quest_code: questCode,
    });
    if (error) throw error;
    return data as unknown as { awarded: boolean; xp_amount: number; week_key: string };
  },
};
