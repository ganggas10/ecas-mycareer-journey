import { getSupabaseClient, supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type SeasonalSettingsRow = Database["public"]["Tables"]["seasonal_settings"]["Row"];
export type SeasonalThemeType = SeasonalSettingsRow["theme_type"];
export type SeasonalActivationMode = SeasonalSettingsRow["activation_mode"];
export type SeasonalIntensity = SeasonalSettingsRow["animation_intensity"];

export interface SeasonalSettingsInput {
  is_enabled: boolean;
  activation_mode: SeasonalActivationMode;
  theme_type: SeasonalThemeType;
  animation_intensity: SeasonalIntensity;

  // 9 Individual Effect Toggles
  enable_snowfall: boolean;
  enable_christmas_tree: boolean;
  enable_santa_claus: boolean;
  enable_christmas_decorations: boolean;
  enable_christmas_lights: boolean;
  enable_new_year_fireworks: boolean;
  enable_new_year_confetti: boolean;
  enable_sparkle_effect: boolean;
  enable_new_year_banner: boolean;

  // Period & Timezone
  start_date: string | null;
  end_date: string | null;
  timezone: string;

  // 8 Granular Intensity / Display Controls
  snow_intensity: number;
  snowflake_size: number;
  animation_speed: number;
  rotation_speed: number;
  glow_intensity: number;
  particle_count: number;
  firework_intensity: number;
  confetti_intensity: number;
  santa_frequency: number;

  // New Year Banner Customization
  new_year_text: string;
  new_year_year: number;
}

export const DEFAULT_SEASONAL_SETTINGS: SeasonalSettingsInput = {
  is_enabled: false,
  activation_mode: "manual",
  theme_type: "christmas_new_year",
  animation_intensity: "medium",
  enable_snowfall: true,
  enable_christmas_tree: true,
  enable_santa_claus: true,
  enable_christmas_decorations: true,
  enable_christmas_lights: true,
  enable_new_year_fireworks: true,
  enable_new_year_confetti: true,
  enable_sparkle_effect: true,
  enable_new_year_banner: true,
  start_date: null,
  end_date: null,
  timezone: "Asia/Jakarta",
  snow_intensity: 55,
  snowflake_size: 100,
  animation_speed: 50,
  rotation_speed: 50,
  glow_intensity: 60,
  particle_count: 55,
  firework_intensity: 45,
  confetti_intensity: 50,
  santa_frequency: 40,
  new_year_text: "Happy New Year",
  new_year_year: new Date().getMonth() === 0 ? new Date().getFullYear() : new Date().getFullYear() + 1,
};

export type SeasonalRuntimeStatus =
  | "disabled"
  | "active_manual"
  | "active_auto"
  | "scheduled"
  | "expired";

export function evaluateSeasonalStatus(
  settings: SeasonalSettingsInput | null | undefined,
  now: Date = new Date(),
): SeasonalRuntimeStatus {
  if (!settings || !settings.is_enabled) {
    return "disabled";
  }

  if (settings.activation_mode === "manual") {
    return "active_manual";
  }

  const nowMs = now.getTime();
  const startMs = settings.start_date ? new Date(settings.start_date).getTime() : null;
  const endMs = settings.end_date ? new Date(settings.end_date).getTime() : null;

  if (startMs !== null && !Number.isNaN(startMs) && nowMs < startMs) {
    return "scheduled";
  }

  if (endMs !== null && !Number.isNaN(endMs) && nowMs > endMs) {
    return "expired";
  }

  return "active_auto";
}

export function isSeasonalEffectActive(
  settings: SeasonalSettingsInput | null | undefined,
  now: Date = new Date(),
): boolean {
  const status = evaluateSeasonalStatus(settings, now);
  return status === "active_manual" || status === "active_auto";
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(val)));
}

export const seasonalService = {
  async getGlobalSettings(): Promise<SeasonalSettingsRow | null> {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from("seasonal_settings")
      .select("*")
      .eq("setting_key", "global")
      .maybeSingle();

    if (error) {
      if (error.code === "42P01" || error.message.toLowerCase().includes("does not exist")) {
        return null;
      }
      throw error;
    }
    return (data as SeasonalSettingsRow | null) ?? null;
  },

  async saveGlobalSettings(
    actorId: string,
    payload: SeasonalSettingsInput,
  ): Promise<SeasonalSettingsRow> {
    const client = getSupabaseClient();
    const record = {
      setting_key: "global",
      is_enabled: payload.is_enabled,
      activation_mode: payload.activation_mode,
      theme_type: payload.theme_type,
      animation_intensity: payload.animation_intensity,
      enable_snowfall: payload.enable_snowfall,
      enable_christmas_tree: payload.enable_christmas_tree,
      enable_santa_claus: payload.enable_santa_claus,
      enable_christmas_decorations: payload.enable_christmas_decorations,
      enable_christmas_lights: payload.enable_christmas_lights,
      enable_new_year_fireworks: payload.enable_new_year_fireworks,
      enable_new_year_confetti: payload.enable_new_year_confetti,
      enable_sparkle_effect: payload.enable_sparkle_effect,
      enable_new_year_banner: payload.enable_new_year_banner,
      start_date: payload.start_date || null,
      end_date: payload.end_date || null,
      timezone: payload.timezone || "Asia/Jakarta",
      snow_intensity: clamp(payload.snow_intensity, 10, 100),
      snowflake_size: clamp(payload.snowflake_size, 50, 160),
      animation_speed: clamp(payload.animation_speed, 10, 100),
      rotation_speed: clamp(payload.rotation_speed, 0, 100),
      glow_intensity: clamp(payload.glow_intensity, 10, 100),
      particle_count: clamp(payload.particle_count, 10, 150),
      firework_intensity: clamp(payload.firework_intensity, 10, 100),
      confetti_intensity: clamp(payload.confetti_intensity, 10, 100),
      santa_frequency: clamp(payload.santa_frequency, 10, 100),
      new_year_text: payload.new_year_text.trim() || "Happy New Year",
      new_year_year: clamp(payload.new_year_year, 2020, 2100),
      updated_by: actorId,
    };

    const { data, error } = await client
      .from("seasonal_settings")
      .upsert(record, { onConflict: "setting_key" })
      .select("*")
      .single();

    if (error) throw error;

    await client.from("admin_audit_logs").insert({
      actor_id: actorId,
      action: "update_seasonal_settings",
      target_table: "seasonal_settings",
      target_id: data.id,
      metadata: {
        is_enabled: record.is_enabled,
        activation_mode: record.activation_mode,
        theme_type: record.theme_type,
        animation_intensity: record.animation_intensity,
      },
    });

    return data as SeasonalSettingsRow;
  },
};
