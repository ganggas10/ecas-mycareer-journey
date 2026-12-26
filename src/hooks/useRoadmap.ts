import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { roadmapService } from "@/services/roadmap.service";
import { useAuth } from "@/hooks/useAuth";
import type { CareerPathRecord, MilestoneStatus } from "@/types/career";

export function useCareerPaths() {
  return useQuery({
    queryKey: ["career_paths", "published"],
    queryFn: () => roadmapService.listCareerPaths(),
  });
}

export function useRoadmap() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: ["roadmap", userId],
    queryFn: () => (userId ? roadmapService.getActiveRoadmap(userId) : Promise.resolve(null)),
    enabled: Boolean(userId),
  });
}

export function useCreateRoadmap() {
  const { userId } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (path: CareerPathRecord) => {
      if (!userId) throw new Error("Not authenticated");
      return roadmapService.createRoadmapForPath(userId, path);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["roadmap", userId] });
      await qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}

export function useUpdateMilestone() {
  const { userId } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ milestoneId, status }: { milestoneId: string; status: MilestoneStatus }) =>
      roadmapService.updateMilestoneStatus(milestoneId, status),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["roadmap", userId] });
      await qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}
