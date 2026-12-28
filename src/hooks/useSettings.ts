import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { settingsService } from "@/services/settings.service";
import { profileService } from "@/services/profile.service";
import { rewardService } from "@/services/reward.service";
import { authService } from "@/services/auth.service";
import type { Database } from "@/integrations/supabase/types";

export function useUserSettings(userId?: string) {
  return useQuery({
    queryKey: ["settings", "preferences", userId],
    queryFn: () => settingsService.getOrCreateSettings(userId!),
    enabled: Boolean(userId),
  });
}

export function useUpdateUserSettings(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: Database["public"]["Tables"]["user_settings"]["Update"]) =>
      settingsService.updateSettings(userId!, patch),
    onSuccess: (updated) => {
      qc.setQueryData(["settings", "preferences", userId], updated);
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      qc.invalidateQueries({ queryKey: ["roadmap"] });
    },
  });
}

export function useUserInterests(userId?: string) {
  return useQuery({
    queryKey: ["settings", "interests", userId],
    queryFn: () => profileService.getInterests(userId!),
    enabled: Boolean(userId),
  });
}

export function useSaveUserInterests(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (interests: string[]) => settingsService.saveUserInterests(userId!, interests),
    onSuccess: (saved) => {
      qc.setQueryData(["settings", "interests", userId], saved);
      qc.invalidateQueries({ queryKey: ["roadmap"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
}

export function usePrivacyIntegrations(userId?: string) {
  return useQuery({
    queryKey: ["settings", "privacy", userId],
    queryFn: () => settingsService.getPrivacyIntegrations(userId!),
    enabled: Boolean(userId),
  });
}

export function useAuthSecurityInfo(userId?: string) {
  return useQuery({
    queryKey: ["settings", "security", userId],
    queryFn: () => authService.getAuthSecurityInfo(),
    enabled: Boolean(userId),
  });
}

export function useLoginActivities(userId?: string) {
  return useQuery({
    queryKey: ["settings", "login-activities", userId],
    queryFn: () => settingsService.getLoginActivities(userId!),
    enabled: Boolean(userId),
  });
}

export function useDeletionRequests(userId?: string) {
  return useQuery({
    queryKey: ["settings", "deletion-requests", userId],
    queryFn: () => settingsService.getDeletionRequests(userId!),
    enabled: Boolean(userId),
  });
}

export function useSupportTickets(userId?: string) {
  return useQuery({
    queryKey: ["settings", "support-tickets", userId],
    queryFn: () => settingsService.getSupportTickets(userId!),
    enabled: Boolean(userId),
  });
}

export function useSettingsPayoutMethods(userId?: string) {
  return useQuery({
    queryKey: ["settings", "payout-methods", userId],
    queryFn: () => settingsService.listPayoutMethods(userId!),
    enabled: Boolean(userId),
  });
}

export function useAddSettingsPayoutMethod(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: rewardService.savePayoutMethod,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings", "payout-methods", userId] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}

export function useUpdateSettingsPayoutMethod(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: settingsService.updatePayoutMethod,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings", "payout-methods", userId] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}

export function useSetPrimaryPayoutMethod(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (methodId: string) => settingsService.setPrimaryPayoutMethod(methodId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings", "payout-methods", userId] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}

export function useDeactivateSettingsPayoutMethod(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (methodId: string) => rewardService.deactivatePayoutMethod(methodId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["settings", "payout-methods", userId] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}
