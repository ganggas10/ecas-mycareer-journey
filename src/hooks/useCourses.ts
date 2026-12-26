import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { courseService } from "@/services/course.service";

export function useCoursesCatalog(userId?: string) {
  return useQuery({
    queryKey: ["courses-catalog", userId],
    queryFn: () => courseService.listCoursesWithProgress(userId!),
    enabled: Boolean(userId),
  });
}

export function useCourseDetail(courseId?: string, userId?: string) {
  return useQuery({
    queryKey: ["course-detail", courseId, userId],
    queryFn: () => courseService.getCourseDetail(courseId!, userId!),
    enabled: Boolean(courseId && userId),
  });
}

export function useLessonContext(lessonId?: string, userId?: string) {
  return useQuery({
    queryKey: ["lesson-context", lessonId, userId],
    queryFn: () => courseService.getLessonContext(lessonId!, userId!),
    enabled: Boolean(lessonId && userId),
  });
}

export function useEnrollCourse(userId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (courseId: string) => courseService.enrollInCourse(userId!, courseId),
    onSuccess: (_data, courseId) => {
      queryClient.invalidateQueries({ queryKey: ["courses-catalog", userId] });
      queryClient.invalidateQueries({ queryKey: ["course-detail", courseId, userId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary", userId] });
    },
  });
}

export function useToggleLessonCompletion(userId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (vars: { courseId: string; lessonId: string; completed: boolean }) =>
      courseService.toggleLessonCompletion({
        userId: userId!,
        courseId: vars.courseId,
        lessonId: vars.lessonId,
        completed: vars.completed,
      }),
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: ["lesson-context", vars.lessonId, userId] });
      queryClient.invalidateQueries({ queryKey: ["course-detail", vars.courseId, userId] });
      queryClient.invalidateQueries({ queryKey: ["courses-catalog", userId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-summary", userId] });
    },
  });
}
