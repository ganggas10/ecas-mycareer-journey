import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  projectService,
  type ProjectRow,
  type ProjectSubmissionRow,
  type UploadedSubmissionFile,
} from "@/services/project.service";

export function useProjectsCatalog(userId?: string) {
  return useQuery({
    queryKey: ["projects-catalog", userId],
    queryFn: () => projectService.listProjectsWithSubmissions(userId!),
    enabled: Boolean(userId),
  });
}

export function useProjectDetail(projectId?: string, userId?: string) {
  return useQuery({
    queryKey: ["project-detail", projectId, userId],
    queryFn: () => projectService.getProjectDetail(projectId!, userId!),
    enabled: Boolean(projectId && userId),
  });
}

export function useSubmitProject(userId?: string, projectId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      submissionId?: string;
      submissionText: string;
      externalUrl: string | null;
      files: UploadedSubmissionFile[];
    }) => {
      if (vars.submissionId) {
        return projectService.updateEditableSubmission({
          submissionId: vars.submissionId,
          userId: userId!,
          submissionText: vars.submissionText,
          externalUrl: vars.externalUrl,
          files: vars.files,
        });
      }
      return projectService.submitProject({
        userId: userId!,
        projectId: projectId!,
        submissionText: vars.submissionText,
        externalUrl: vars.externalUrl,
        files: vars.files,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project-detail", projectId, userId] });
      queryClient.invalidateQueries({ queryKey: ["projects-catalog", userId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary", userId] });
    },
  });
}

export function useAddApprovedSubmissionToPortfolio(userId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: {
      project: ProjectRow;
      submission: ProjectSubmissionRow;
      lang: "id" | "en";
    }) =>
      projectService.addApprovedSubmissionToPortfolio({
        userId: userId!,
        project: vars.project,
        submission: vars.submission,
        lang: vars.lang,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary", userId] });
      queryClient.invalidateQueries({ queryKey: ["portfolio", userId] });
    },
  });
}
