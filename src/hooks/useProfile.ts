import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { profileService, type OnboardingPayload } from "@/services/profile.service";
import { useAuth } from "@/hooks/useAuth";

export function useProfile() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: ["profile", userId],
    queryFn: () => (userId ? profileService.getProfile(userId) : Promise.resolve(null)),
    enabled: Boolean(userId),
  });
}

export function useUserInterests() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: ["user_interests", userId],
    queryFn: () => (userId ? profileService.getInterests(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  });
}

export function useCompleteOnboarding() {
  const { userId, refreshAuth } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: OnboardingPayload) => {
      if (!userId) throw new Error("Not authenticated");
      return profileService.completeOnboarding(userId, payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["profile", userId] });
      await queryClient.invalidateQueries({ queryKey: ["user_interests", userId] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard", userId] });
      await refreshAuth();
    },
  });
}
