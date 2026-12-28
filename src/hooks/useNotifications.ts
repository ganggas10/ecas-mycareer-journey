import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationService } from "@/services/notification.service";
import { useAuth } from "@/hooks/useAuth";

export function useNotifications(enabled = true) {
  const { userId } = useAuth();
  return useQuery({
    queryKey: ["notifications", userId],
    queryFn: () =>
      userId ? notificationService.listUserNotifications(userId) : Promise.resolve([]),
    enabled: Boolean(userId) && enabled,
  });
}

export function useMarkAllNotificationsRead() {
  const { userId } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => {
      if (!userId) throw new Error("Not authenticated");
      return notificationService.markAllRead(userId);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["notifications", userId] });
      await qc.invalidateQueries({ queryKey: ["dashboard", userId] });
    },
  });
}
