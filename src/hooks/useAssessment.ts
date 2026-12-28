import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { assessmentService } from "@/services/assessment.service";
import { useAuth } from "@/hooks/useAuth";

export function usePublishedAssessments() {
  return useQuery({
    queryKey: ["assessments", "published"],
    queryFn: () => assessmentService.listPublishedAssessments(),
  });
}

export function useUserAssessmentHistory() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: ["assessment_attempts", userId],
    queryFn: () => (userId ? assessmentService.listUserAttempts(userId) : Promise.resolve([])),
    enabled: Boolean(userId),
  });
}

export function useAssessmentDetail(assessmentId: string | undefined) {
  return useQuery({
    queryKey: ["assessment", assessmentId],
    queryFn: () => assessmentService.getAssessmentWithQuestions(assessmentId!),
    enabled: Boolean(assessmentId),
  });
}

export function useAssessmentResult(attemptId: string | undefined) {
  return useQuery({
    queryKey: ["assessment_result", attemptId],
    queryFn: () => assessmentService.getAttemptResult(attemptId!),
    enabled: Boolean(attemptId),
  });
}

export function useSubmitAssessment() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: assessmentService.submitAttempt,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["assessment_attempts", userId] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}
