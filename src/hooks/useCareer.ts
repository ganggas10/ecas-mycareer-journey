import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { careerService } from "@/services/career.service";

export function useVerifiedJobs() {
  return useQuery({
    queryKey: ["career-verified-jobs"],
    queryFn: () => careerService.listVerifiedJobs(),
  });
}

export function useMyApplications(userId?: string) {
  return useQuery({
    queryKey: ["career-my-applications", userId],
    queryFn: () => careerService.listMyApplications(userId!),
    enabled: Boolean(userId),
  });
}

export function useMyInvitations(userId?: string) {
  return useQuery({
    queryKey: ["career-my-invitations", userId],
    queryFn: () => careerService.listMyInvitations(userId!),
    enabled: Boolean(userId),
  });
}

export function useSavedJobIds(userId?: string) {
  return useQuery({
    queryKey: ["career-saved-jobs", userId],
    queryFn: () => careerService.listSavedJobIds(userId!),
    enabled: Boolean(userId),
  });
}

export function useMyInterviews(userId?: string) {
  return useQuery({
    queryKey: ["career-my-interviews", userId],
    queryFn: () => careerService.listMyInterviews(userId!),
    enabled: Boolean(userId),
  });
}

export function useCareerMutations(userId?: string) {
  const qc = useQueryClient();

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["career-verified-jobs"] });
    qc.invalidateQueries({ queryKey: ["career-my-applications", userId] });
    qc.invalidateQueries({ queryKey: ["career-my-invitations", userId] });
    qc.invalidateQueries({ queryKey: ["career-saved-jobs", userId] });
    qc.invalidateQueries({ queryKey: ["career-my-interviews", userId] });
  };

  return {
    applyToJob: useMutation({
      mutationFn: (payload: Parameters<typeof careerService.applyToJob>[0]) =>
        careerService.applyToJob(payload),
      onSuccess: invalidateAll,
    }),
    withdrawApplication: useMutation({
      mutationFn: (applicationId: string) => careerService.withdrawApplication(applicationId),
      onSuccess: invalidateAll,
    }),
    respondToInvitation: useMutation({
      mutationFn: (vars: { invitationId: string; status: "accepted" | "declined" }) =>
        careerService.respondToInvitation(vars.invitationId, vars.status),
      onSuccess: invalidateAll,
    }),
    reportJobOrCompany: useMutation({
      mutationFn: (payload: Parameters<typeof careerService.reportCompanyOrJob>[1]) =>
        careerService.reportCompanyOrJob(userId!, payload),
    }),
    toggleSaveJob: useMutation({
      mutationFn: (vars: { jobId: string; currentlySaved: boolean }) =>
        careerService.toggleSaveJob(userId!, vars.jobId, vars.currentlySaved),
      onSuccess: invalidateAll,
    }),
  };
}
