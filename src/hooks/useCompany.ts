import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { companyService } from "@/services/company.service";

export function useMyCompany(userId?: string) {
  return useQuery({
    queryKey: ["my-company", userId],
    queryFn: () => companyService.getMyCompany(userId!),
    enabled: Boolean(userId),
  });
}

export function useCompanyOverview(userId?: string) {
  return useQuery({
    queryKey: ["company-overview", userId],
    queryFn: () => companyService.getOverview(userId!),
    enabled: Boolean(userId),
  });
}

export function useCompanyJobs(companyId?: string) {
  return useQuery({
    queryKey: ["company-jobs", companyId],
    queryFn: () => companyService.listMyJobs(companyId!),
    enabled: Boolean(companyId),
  });
}

export function useCompanyApplications(companyId?: string) {
  return useQuery({
    queryKey: ["company-applications", companyId],
    queryFn: () => companyService.listCompanyApplications(companyId!),
    enabled: Boolean(companyId),
  });
}

export function useCompanyProjects(companyId?: string) {
  return useQuery({
    queryKey: ["company-projects", companyId],
    queryFn: () => companyService.listCompanyProjects(companyId!),
    enabled: Boolean(companyId),
  });
}

export function useOpenTalents(
  enabled: boolean,
  filters: { search?: string; skill?: string; location?: string },
) {
  return useQuery({
    queryKey: ["company-open-talents", filters],
    queryFn: () => companyService.searchOpenTalents(filters),
    enabled,
  });
}

export function useCompanyInvitations(companyId?: string) {
  return useQuery({
    queryKey: ["company-invitations", companyId],
    queryFn: () => companyService.listSentInvitations(companyId!),
    enabled: Boolean(companyId),
  });
}

export function useCompanyInterviews(companyId?: string) {
  return useQuery({
    queryKey: ["company-interviews", companyId],
    queryFn: () => companyService.listCompanyInterviews(companyId!),
    enabled: Boolean(companyId),
  });
}

export function useCompanyFavoriteTalents(companyId?: string) {
  return useQuery({
    queryKey: ["company-favorite-talents", companyId],
    queryFn: () => companyService.listFavoriteTalentIds(companyId!),
    enabled: Boolean(companyId),
  });
}

export function useCompanyMutations(userId?: string, companyId?: string) {
  const qc = useQueryClient();

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["my-company", userId] });
    qc.invalidateQueries({ queryKey: ["company-overview", userId] });
    qc.invalidateQueries({ queryKey: ["company-jobs", companyId] });
    qc.invalidateQueries({ queryKey: ["company-applications", companyId] });
    qc.invalidateQueries({ queryKey: ["company-projects", companyId] });
    qc.invalidateQueries({ queryKey: ["company-invitations", companyId] });
    qc.invalidateQueries({ queryKey: ["company-interviews", companyId] });
    qc.invalidateQueries({ queryKey: ["company-favorite-talents", companyId] });
    qc.invalidateQueries({ queryKey: ["career-verified-jobs"] });
  };

  return {
    registerCompany: useMutation({
      mutationFn: (payload: Parameters<typeof companyService.registerCompany>[0]) =>
        companyService.registerCompany(payload),
      onSuccess: invalidateAll,
    }),
    updateCompany: useMutation({
      mutationFn: (payload: Parameters<typeof companyService.updateMyCompany>[1]) =>
        companyService.updateMyCompany(companyId!, payload),
      onSuccess: invalidateAll,
    }),
    saveJob: useMutation({
      mutationFn: (payload: Parameters<typeof companyService.saveJob>[1]) =>
        companyService.saveJob(companyId!, payload),
      onSuccess: invalidateAll,
    }),
    deleteJob: useMutation({
      mutationFn: (jobId: string) => companyService.deleteJob(jobId),
      onSuccess: invalidateAll,
    }),
    updateApplicationStatus: useMutation({
      mutationFn: (payload: Parameters<typeof companyService.updateApplicationStatus>[0]) =>
        companyService.updateApplicationStatus(payload),
      onSuccess: invalidateAll,
    }),
    sendInvitation: useMutation({
      mutationFn: (payload: Parameters<typeof companyService.sendTalentInvitation>[0]) =>
        companyService.sendTalentInvitation(payload),
      onSuccess: invalidateAll,
    }),
    proposeProject: useMutation({
      mutationFn: (payload: Parameters<typeof companyService.proposeRealWorldProject>[1]) =>
        companyService.proposeRealWorldProject(companyId!, payload),
      onSuccess: invalidateAll,
    }),
    scheduleInterview: useMutation({
      mutationFn: (payload: Parameters<typeof companyService.scheduleInterview>[0]) =>
        companyService.scheduleInterview(payload),
      onSuccess: invalidateAll,
    }),
    toggleFavoriteTalent: useMutation({
      mutationFn: (vars: { candidateUserId: string; currentlyFav: boolean }) =>
        companyService.toggleFavoriteTalent(companyId!, vars.candidateUserId, vars.currentlyFav),
      onSuccess: invalidateAll,
    }),
  };
}
