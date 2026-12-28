import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminRewardService } from "@/services/admin-reward.service";

export function useAdminRewardsOverview() {
  return useQuery({
    queryKey: ["admin", "rewards", "overview"],
    queryFn: () => adminRewardService.getOverview(),
  });
}

export function useAdminWithdrawals() {
  return useQuery({
    queryKey: ["admin", "rewards", "withdrawals"],
    queryFn: () => adminRewardService.getWithdrawals(),
  });
}

export function useAdminRewardSettings() {
  return useQuery({
    queryKey: ["admin", "rewards", "settings"],
    queryFn: () => adminRewardService.getSettingsData(),
  });
}

export function useAdminRewardReports() {
  return useQuery({
    queryKey: ["admin", "rewards", "reports"],
    queryFn: () => adminRewardService.getReportsData(),
  });
}

export function useProcessWithdrawal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminRewardService.processWithdrawal,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "rewards"] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}

export function useAdminAdjustXp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminRewardService.adjustUserXp,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "rewards"] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}

export function useAdminSetRewardFreeze() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminRewardService.setUserFreeze,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "rewards"] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}

export function useUpdateXpRule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminRewardService.updateXpRule,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "rewards"] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}

export function usePublishExchangeRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminRewardService.publishExchangeRate,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "rewards"] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}

export function useUpdateRewardSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminRewardService.updateRewardSettings,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "rewards"] });
      qc.invalidateQueries({ queryKey: ["rewards"] });
    },
  });
}
