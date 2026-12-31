import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_SEASONAL_SETTINGS,
  evaluateSeasonalStatus,
  isSeasonalEffectActive,
  seasonalService,
  type SeasonalRuntimeStatus,
  type SeasonalSettingsInput,
  type SeasonalSettingsRow,
} from "@/services/seasonal.service";

interface SeasonalContextValue {
  settings: SeasonalSettingsInput;
  rawRow: SeasonalSettingsRow | null;
  effectiveSettings: SeasonalSettingsInput;
  runtimeStatus: SeasonalRuntimeStatus;
  isActive: boolean;
  isPreviewing: boolean;
  isLoading: boolean;
  setPreviewOverride: (draft: SeasonalSettingsInput | null) => void;
  refetch: () => Promise<unknown>;
}

const SeasonalContext = createContext<SeasonalContextValue | undefined>(undefined);

export function SeasonalProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [previewOverride, setPreviewOverride] = useState<SeasonalSettingsInput | null>(null);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  const query = useQuery({
    queryKey: ["seasonal-settings-global"],
    queryFn: () => seasonalService.getGlobalSettings(),
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  // Periodic minute tick so Auto mode transitions cleanly at start/end boundaries
  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // Live Supabase Realtime listener so Admin changes propagate immediately to all open roles
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    const channel = client
      .channel("seasonal-settings-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "seasonal_settings" },
        () => {
          void qc.invalidateQueries({ queryKey: ["seasonal-settings-global"] });
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [qc]);

  const rawRow = query.data ?? null;
  const settings: SeasonalSettingsInput = rawRow
    ? {
        is_enabled: rawRow.is_enabled,
        activation_mode: rawRow.activation_mode,
        theme_type: rawRow.theme_type,
        animation_intensity: rawRow.animation_intensity,
        enable_snowfall: rawRow.enable_snowfall,
        enable_christmas_tree: rawRow.enable_christmas_tree ?? true,
        enable_santa_claus: rawRow.enable_santa_claus ?? true,
        enable_christmas_decorations: rawRow.enable_christmas_decorations,
        enable_christmas_lights: rawRow.enable_christmas_lights,
        enable_new_year_fireworks: rawRow.enable_new_year_fireworks,
        enable_new_year_confetti: rawRow.enable_new_year_confetti,
        enable_sparkle_effect: rawRow.enable_sparkle_effect,
        enable_new_year_banner: rawRow.enable_new_year_banner ?? true,
        start_date: rawRow.start_date,
        end_date: rawRow.end_date,
        timezone: rawRow.timezone ?? "Asia/Jakarta",
        snow_intensity: rawRow.snow_intensity,
        snowflake_size: rawRow.snowflake_size ?? 100,
        animation_speed: rawRow.animation_speed,
        rotation_speed: rawRow.rotation_speed ?? 50,
        glow_intensity: rawRow.glow_intensity ?? 60,
        particle_count: rawRow.particle_count,
        firework_intensity: rawRow.firework_intensity,
        confetti_intensity: rawRow.confetti_intensity ?? 50,
        santa_frequency: rawRow.santa_frequency ?? 40,
        new_year_text: rawRow.new_year_text ?? "Happy New Year",
        new_year_year: rawRow.new_year_year ?? DEFAULT_SEASONAL_SETTINGS.new_year_year,
      }
    : DEFAULT_SEASONAL_SETTINGS;

  const isPreviewing = previewOverride !== null;
  const effectiveSettings = previewOverride ?? settings;
  const runtimeStatus = evaluateSeasonalStatus(settings, nowTick);
  const isActive = isPreviewing ? true : isSeasonalEffectActive(settings, nowTick);

  return (
    <SeasonalContext.Provider
      value={{
        settings,
        rawRow,
        effectiveSettings,
        runtimeStatus,
        isActive,
        isPreviewing,
        isLoading: query.isLoading,
        setPreviewOverride,
        refetch: () => query.refetch(),
      }}
    >
      {children}
    </SeasonalContext.Provider>
  );
}

export function useSeasonalEffects() {
  const ctx = useContext(SeasonalContext);
  if (!ctx) {
    throw new Error("useSeasonalEffects must be used inside SeasonalProvider");
  }
  return ctx;
}

export function useSaveSeasonalSettings(actorId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: SeasonalSettingsInput) =>
      seasonalService.saveGlobalSettings(actorId!, payload),
    onSuccess: (saved) => {
      qc.setQueryData(["seasonal-settings-global"], saved);
      qc.invalidateQueries({ queryKey: ["seasonal-settings-global"] });
      qc.invalidateQueries({ queryKey: ["admin-overview"] });
    },
  });
}
