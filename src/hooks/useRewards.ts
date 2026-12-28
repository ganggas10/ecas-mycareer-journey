import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { rewardService } from "@/services/reward.service";

export function useRewardsOverview(userId?: string) {
  return useQuery({
    queryKey: ["rewards", userId],
    queryFn: () => rewardService.getUserRewardsOverview(userId!),
    enabled: Boolean(userId),
  });
}

export function useXpLeaderboard(period: "weekly" | "monthly", enabled = true) {
  return useQuery({
    queryKey: ["xp-leaderboard", period],
    queryFn: () => rewardService.getLeaderboard(period),
    enabled,
  });
}

export function useClaimVerifiedXp(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { activityCode: string; referenceId?: string | null }) =>
      rewardService.claimVerifiedXp(vars.activityCode, vars.referenceId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rewards", userId] });
      qc.invalidateQueries({ queryKey: ["xp-leaderboard"] });
      qc.invalidateQueries({ queryKey: ["notifications", userId] });
      qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}

export function useExchangeXp(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (xpAmount: number) => rewardService.exchangeXpToRupiah(xpAmount),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rewards", userId] });
      qc.invalidateQueries({ queryKey: ["notifications", userId] });
      qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}

export function useSavePayoutMethod(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: Parameters<typeof rewardService.savePayoutMethod>[0]) =>
      rewardService.savePayoutMethod(vars),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rewards", userId] });
    },
  });
}

export function useDeactivatePayoutMethod(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (methodId: string) => rewardService.deactivatePayoutMethod(methodId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rewards", userId] });
    },
  });
}

export function useRequestWithdrawal(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { payoutMethodId: string; amount: number }) =>
      rewardService.requestWithdrawal(vars.payoutMethodId, vars.amount),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rewards", userId] });
      qc.invalidateQueries({ queryKey: ["notifications", userId] });
      qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}

export function useUpdateLeaderboardPrivacy(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (showOnLeaderboard: boolean) =>
      rewardService.setLeaderboardPrivacy(userId!, showOnLeaderboard),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["rewards", userId] });
      qc.invalidateQueries({ queryKey: ["xp-leaderboard"] });
    },
  });
}
