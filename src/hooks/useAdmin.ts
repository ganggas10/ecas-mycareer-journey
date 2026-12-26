import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminService } from "@/services/admin.service";
import type { AppRole } from "@/types/auth";

export function useAdminOverview() {
  return useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => adminService.getOverview(),
  });
}

export function useAdminUsers() {
  return useQuery({
    queryKey: ["admin-users"],
    queryFn: () => adminService.listUsers(),
  });
}

export function useAdminCourses() {
  return useQuery({
    queryKey: ["admin-courses"],
    queryFn: () => adminService.listCoursesFull(),
  });
}

export function useAdminAssessments() {
  return useQuery({
    queryKey: ["admin-assessments"],
    queryFn: () => adminService.listAssessmentsFull(),
  });
}

export function useAdminProjects() {
  return useQuery({
    queryKey: ["admin-projects"],
    queryFn: () => adminService.listProjectsAndSubmissions(),
  });
}

export function useAdminMutations(actorId?: string) {
  const qc = useQueryClient();

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ["admin-overview"] });
    qc.invalidateQueries({ queryKey: ["admin-users"] });
    qc.invalidateQueries({ queryKey: ["admin-courses"] });
    qc.invalidateQueries({ queryKey: ["admin-assessments"] });
    qc.invalidateQueries({ queryKey: ["admin-projects"] });
  };

  return {
    grantRole: useMutation({
      mutationFn: (vars: { targetUserId: string; role: AppRole }) =>
        adminService.grantUserRole(actorId!, vars.targetUserId, vars.role),
      onSuccess: invalidateAll,
    }),
    revokeRole: useMutation({
      mutationFn: (vars: { targetUserId: string; role: AppRole }) =>
        adminService.revokeUserRole(actorId!, vars.targetUserId, vars.role),
      onSuccess: invalidateAll,
    }),
    setPortfolioVisibility: useMutation({
      mutationFn: (vars: { portfolioId: string; isPublic: boolean }) =>
        adminService.setPortfolioVisibility(actorId!, vars.portfolioId, vars.isPublic),
      onSuccess: invalidateAll,
    }),
    saveCourse: useMutation({
      mutationFn: (vars: Parameters<typeof adminService.saveCourse>[1]) =>
        adminService.saveCourse(actorId!, vars),
      onSuccess: invalidateAll,
    }),
    deleteCourse: useMutation({
      mutationFn: (courseId: string) => adminService.deleteCourse(actorId!, courseId),
      onSuccess: invalidateAll,
    }),
    createModule: useMutation({
      mutationFn: (vars: Parameters<typeof adminService.createModule>[1]) =>
        adminService.createModule(actorId!, vars),
      onSuccess: invalidateAll,
    }),
    deleteModule: useMutation({
      mutationFn: (moduleId: string) => adminService.deleteModule(actorId!, moduleId),
      onSuccess: invalidateAll,
    }),
    createLesson: useMutation({
      mutationFn: (vars: Parameters<typeof adminService.createLesson>[1]) =>
        adminService.createLesson(actorId!, vars),
      onSuccess: invalidateAll,
    }),
    deleteLesson: useMutation({
      mutationFn: (lessonId: string) => adminService.deleteLesson(actorId!, lessonId),
      onSuccess: invalidateAll,
    }),
    issueCertificate: useMutation({
      mutationFn: (vars: { targetUserId: string; courseId: string }) =>
        adminService.issueVerifiedCertificate(actorId!, vars.targetUserId, vars.courseId),
      onSuccess: invalidateAll,
    }),
    saveAssessment: useMutation({
      mutationFn: (vars: Parameters<typeof adminService.saveAssessment>[1]) =>
        adminService.saveAssessment(actorId!, vars),
      onSuccess: invalidateAll,
    }),
    deleteAssessment: useMutation({
      mutationFn: (assessmentId: string) => adminService.deleteAssessment(actorId!, assessmentId),
      onSuccess: invalidateAll,
    }),
    createQuestion: useMutation({
      mutationFn: (vars: Parameters<typeof adminService.createQuestion>[1]) =>
        adminService.createQuestion(actorId!, vars),
      onSuccess: invalidateAll,
    }),
    deleteQuestion: useMutation({
      mutationFn: (questionId: string) => adminService.deleteQuestion(actorId!, questionId),
      onSuccess: invalidateAll,
    }),
    createOption: useMutation({
      mutationFn: (vars: Parameters<typeof adminService.createOption>[1]) =>
        adminService.createOption(actorId!, vars),
      onSuccess: invalidateAll,
    }),
    deleteOption: useMutation({
      mutationFn: (optionId: string) => adminService.deleteOption(actorId!, optionId),
      onSuccess: invalidateAll,
    }),
    saveProject: useMutation({
      mutationFn: (vars: Parameters<typeof adminService.saveProject>[1]) =>
        adminService.saveProject(actorId!, vars),
      onSuccess: invalidateAll,
    }),
    deleteProject: useMutation({
      mutationFn: (projectId: string) => adminService.deleteProject(actorId!, projectId),
      onSuccess: invalidateAll,
    }),
    reviewSubmission: useMutation({
      mutationFn: (vars: Parameters<typeof adminService.reviewSubmission>[1]) =>
        adminService.reviewSubmission(actorId!, vars),
      onSuccess: invalidateAll,
    }),
  };
}
