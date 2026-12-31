import { getSupabaseClient } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type ContactMessageRow = Database["public"]["Tables"]["contact_messages"]["Row"];

export interface SecurityMonitorData {
  blocked_24h: number;
  blocked_7d: number;
  active_lockouts: Array<{
    fingerprint: string;
    attempts_15m: number;
    last_seen_at: string;
  }>;
  recent_events: Array<{
    id: string;
    fingerprint: string;
    action: string;
    reason: string;
    created_at: string;
  }>;
}

export const securitySupportService = {
  async submitContactMessage(payload: {
    name: string;
    email: string;
    subject: string;
    message: string;
  }): Promise<string> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("submit_contact_message", {
      _name: payload.name.trim(),
      _email: payload.email.trim(),
      _subject: payload.subject.trim(),
      _message: payload.message.trim(),
    });
    if (error) throw error;
    return String(data);
  },

  async adminGetSecurityMonitor(): Promise<SecurityMonitorData> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("admin_get_security_monitor");
    if (error) throw error;
    const raw = (data ?? {}) as unknown as Partial<SecurityMonitorData>;
    return {
      blocked_24h: Number(raw.blocked_24h ?? 0),
      blocked_7d: Number(raw.blocked_7d ?? 0),
      active_lockouts: Array.isArray(raw.active_lockouts) ? raw.active_lockouts : [],
      recent_events: Array.isArray(raw.recent_events) ? raw.recent_events : [],
    };
  },

  async adminUnblockFingerprint(fingerprint: string): Promise<number> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("admin_unblock_bot_fingerprint", {
      _fingerprint: fingerprint,
    });
    if (error) throw error;
    return Number(data ?? 0);
  },

  async adminListContactMessages(): Promise<ContactMessageRow[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw error;
    return (data ?? []) as ContactMessageRow[];
  },

  async adminUpdateContactMessage(
    id: string,
    actorId: string,
    updates: { status: "new" | "in_progress" | "resolved"; admin_notes?: string },
  ): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client
      .from("contact_messages")
      .update({
        status: updates.status,
        admin_notes: updates.admin_notes ?? "",
        handled_by: actorId,
      })
      .eq("id", id);
    if (error) throw error;
  },
};
