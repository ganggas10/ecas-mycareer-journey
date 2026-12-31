import { getSupabaseClient, supabase } from "@/integrations/supabase/client";

export interface ChatThreadItem {
  id: string;
  thread_type: "recruitment" | "mentoring";
  application_id: string | null;
  company_id: string | null;
  mentor_id: string | null;
  user_id: string;
  counterpart_user_id: string;
  subject: string;
  last_message_preview: string;
  last_message_at: string;
  created_at: string;
  counterpart_name: string;
  counterpart_subtitle: string;
  counterpart_avatar_url: string | null;
  application_status: string | null;
  unread_count: number;
}

export interface ChatMessageItem {
  id: string;
  thread_id: string;
  sender_id: string;
  sender_role: "user" | "company" | "admin" | "mentor";
  body: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export const chatService = {
  async listThreads(): Promise<ChatThreadItem[]> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("list_my_chat_threads");
    if (error) throw error;
    return ((data ?? []) as unknown as ChatThreadItem[]).map((row) => ({
      ...row,
      thread_type: row.thread_type === "mentoring" ? "mentoring" : "recruitment",
      unread_count: Number(row.unread_count ?? 0),
    }));
  },

  async listMessages(threadId: string): Promise<ChatMessageItem[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("chat_messages")
      .select("*")
      .eq("thread_id", threadId)
      .order("created_at", { ascending: true })
      .limit(200);
    if (error) throw error;
    return (data ?? []) as ChatMessageItem[];
  },

  async openRecruitmentChat(applicationId: string): Promise<string> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("open_recruitment_chat", {
      _application_id: applicationId,
    });
    if (error) throw error;
    return String(data);
  },

  async openMentoringChat(mentorId: string): Promise<string> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("open_mentoring_chat", {
      _mentor_id: mentorId,
    });
    if (error) throw error;
    return String(data);
  },

  async sendMessage(threadId: string, body: string): Promise<ChatMessageItem> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("send_chat_message", {
      _thread_id: threadId,
      _body: body.trim(),
    });
    if (error) throw error;
    return data as unknown as ChatMessageItem;
  },

  async markThreadRead(threadId: string): Promise<number> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("mark_chat_thread_read", {
      _thread_id: threadId,
    });
    if (error) throw error;
    return Number(data ?? 0);
  },

  subscribeToChat(
    userId: string,
    onChange: (payload: { table: string; threadId?: string }) => void,
  ): () => void {
    const client = supabase;
    if (!client) return () => {};

    const channel = client
      .channel(`chat-live-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_messages" },
        (payload) => {
          const rec = (payload.new || payload.old) as { thread_id?: string } | null;
          onChange({ table: "chat_messages", threadId: rec?.thread_id });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_threads" },
        (payload) => {
          const rec = (payload.new || payload.old) as { id?: string } | null;
          onChange({ table: "chat_threads", threadId: rec?.id });
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  },
};
