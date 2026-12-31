import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chatService } from "@/services/chat.service";

export function useChatThreads(userId: string | undefined) {
  return useQuery({
    queryKey: ["chat-threads", userId],
    queryFn: () => chatService.listThreads(),
    enabled: Boolean(userId),
    refetchInterval: 30_000,
  });
}

export function useUnreadChatCount(userId: string | undefined): number {
  const { data: threads = [] } = useChatThreads(userId);
  return threads.reduce((sum, t) => sum + (t.unread_count || 0), 0);
}

export function useChatMessages(threadId: string | null) {
  return useQuery({
    queryKey: ["chat-messages", threadId],
    queryFn: () => chatService.listMessages(threadId!),
    enabled: Boolean(threadId),
  });
}

export function useChatRealtime(userId: string | undefined, activeThreadId: string | null) {
  const qc = useQueryClient();

  useEffect(() => {
    if (!userId) return;
    const unsubscribe = chatService.subscribeToChat(userId, ({ threadId }) => {
      void qc.invalidateQueries({ queryKey: ["chat-threads", userId] });
      if (threadId && threadId === activeThreadId) {
        void qc.invalidateQueries({ queryKey: ["chat-messages", activeThreadId] });
      } else if (activeThreadId) {
        void qc.invalidateQueries({ queryKey: ["chat-messages", activeThreadId] });
      }
    });
    return unsubscribe;
  }, [userId, activeThreadId, qc]);
}

export function useSendChatMessage(userId: string | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ threadId, body }: { threadId: string; body: string }) =>
      chatService.sendMessage(threadId, body),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ["chat-messages", vars.threadId] });
      void qc.invalidateQueries({ queryKey: ["chat-threads", userId] });
    },
  });
}
