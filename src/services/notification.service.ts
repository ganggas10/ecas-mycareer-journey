import { getSupabaseClient } from "@/integrations/supabase/client";

export interface NotificationRecord {
  id: string;
  user_id: string;
  title_id: string;
  title_en: string;
  message_id: string;
  message_en: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

export const notificationService = {
  async listUserNotifications(userId: string): Promise<NotificationRecord[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(15);
    if (error) throw error;
    return (data ?? []) as NotificationRecord[];
  },

  async markAllRead(userId: string) {
    const client = getSupabaseClient();
    const { error } = await client
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", userId)
      .eq("is_read", false);
    if (error) throw error;
  },
};
