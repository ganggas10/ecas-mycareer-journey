import { getSupabaseClient, supabase } from "@/integrations/supabase/client";
import { rewardService } from "@/services/reward.service";
import type {
  ExperienceLevel,
  ProfileEducationItem,
  ProfileExperienceItem,
  SupportedLanguage,
  UserProfile,
} from "@/types/auth";
import type { Json } from "@/types/database";

export interface OnboardingPayload {
  full_name: string;
  date_of_birth: string | null;
  education_level: string;
  occupation: string;
  location: string;
  experience_level: ExperienceLevel;
  interests: string[];
  career_goal: string;
  preferred_language: SupportedLanguage;
  learning_summary: string;
}

export const profileService = {
  async getProfile(userId: string): Promise<UserProfile | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (error) throw error;
    return data as UserProfile | null;
  },

  async getInterests(userId: string): Promise<string[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("user_interests")
      .select("interest_name")
      .eq("user_id", userId);
    if (error) throw error;
    return (data ?? []).map((row) => row.interest_name);
  },

  async ensureProfile(
    userId: string,
    fullName = "",
    preferredLanguage: SupportedLanguage = "id"
  ): Promise<UserProfile> {
    const existing = await this.getProfile(userId);
    if (existing) return existing;

    const client = getSupabaseClient();
    const { data, error } = await client
      .from("profiles")
      .insert({
        id: userId,
        full_name: fullName,
        preferred_language: preferredLanguage,
      })
      .select("*")
      .single();

    if (error) throw error;
    await rewardService.tryClaimVerifiedXp("profile_complete", null);
    return data as UserProfile;
  },

  async completeOnboarding(userId: string, payload: OnboardingPayload): Promise<UserProfile> {
    const client = getSupabaseClient();

    // 1. Ensure profile exists first
    await this.ensureProfile(userId, payload.full_name, payload.preferred_language);

    // 2. Replace user_interests atomically for this user before marking onboarding_completed = true
    const { error: deleteErr } = await client
      .from("user_interests")
      .delete()
      .eq("user_id", userId);
    if (deleteErr) throw deleteErr;

    if (payload.interests.length > 0) {
      const rows = payload.interests.map((interest_name) => ({
        user_id: userId,
        interest_name,
      }));
      const { error: insertErr } = await client.from("user_interests").insert(rows);
      if (insertErr) throw insertErr;
    }

    // 3. Persist profile fields and mark onboarding_completed = true ONLY after interests succeed
    const { data, error: updateErr } = await client
      .from("profiles")
      .update({
        full_name: payload.full_name,
        date_of_birth: payload.date_of_birth || null,
        education_level: payload.education_level,
        occupation: payload.occupation,
        location: payload.location,
        experience_level: payload.experience_level,
        career_goal: payload.career_goal,
        preferred_language: payload.preferred_language,
        bio: payload.learning_summary,
        onboarding_completed: true,
      })
      .eq("id", userId)
      .select("*")
      .single();

    if (updateErr) throw updateErr;
    await rewardService.tryClaimVerifiedXp("profile_complete", null);
    return data as UserProfile;
  },

  async updateProfileFields(
    userId: string,
    patch: Partial<{
      full_name: string;
      username: string | null;
      education_level: string;
      occupation: string;
      location: string;
      phone: string;
      bio: string;
      career_goal: string;
      experience_level: ExperienceLevel;
      educations: ProfileEducationItem[];
      experiences: ProfileExperienceItem[];
      skills: string[];
      preferred_language: SupportedLanguage;
      avatar_url: string | null;
      avatar_path: string | null;
    }>
  ): Promise<UserProfile> {
    const client = getSupabaseClient();
    const { educations, experiences, skills, ...rest } = patch;
    const { data, error } = await client
      .from("profiles")
      .update({
        ...rest,
        ...(educations !== undefined ? { educations: educations as unknown as Json } : {}),
        ...(experiences !== undefined ? { experiences: experiences as unknown as Json } : {}),
        ...(skills !== undefined ? { skills: skills as unknown as Json } : {}),
      })
      .eq("id", userId)
      .select("*")
      .single();
    if (error) throw error;
    await rewardService.tryClaimVerifiedXp("profile_complete", null);
    return data as UserProfile;
  },

  async uploadAvatar(userId: string, file: File): Promise<string> {
    const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!allowed.has(file.type)) {
      throw new Error("INVALID_AVATAR_TYPE");
    }
    if (file.size > 2 * 1024 * 1024) {
      throw new Error("AVATAR_TOO_LARGE");
    }

    const client = getSupabaseClient();
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const filePath = `${userId}/avatar-${Date.now()}.${ext}`;

    const { error: uploadErr } = await client.storage
      .from("avatars")
      .upload(filePath, file, { upsert: true });
    if (uploadErr) throw uploadErr;

    const { data } = client.storage.from("avatars").getPublicUrl(filePath);
    await this.updateProfileFields(userId, { avatar_url: data.publicUrl });
    return data.publicUrl;
  },
};
