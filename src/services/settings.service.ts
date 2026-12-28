import { getSupabaseClient } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/types/database";

export type UserSettingsRow = Database["public"]["Tables"]["user_settings"]["Row"];
export type LoginActivityRow = Database["public"]["Tables"]["user_login_activities"]["Row"];
export type SupportTicketRow = Database["public"]["Tables"]["support_tickets"]["Row"];
export type DeletionRequestRow = Database["public"]["Tables"]["account_deletion_requests"]["Row"];
export type PayoutMethodRow = Database["public"]["Tables"]["payout_methods"]["Row"];

export type NotificationCategoryKey =
  | "account_activity"
  | "learning"
  | "assessment"
  | "roadmap"
  | "xp_achievement"
  | "rewards_withdrawal"
  | "career"
  | "community"
  | "mentorship";

export interface NotificationChannelPrefs {
  in_app: boolean;
  email: boolean;
  push: boolean;
}

export type NotificationPrefsMap = Record<NotificationCategoryKey, NotificationChannelPrefs>;

export const NOTIFICATION_CATEGORIES: NotificationCategoryKey[] = [
  "account_activity",
  "learning",
  "assessment",
  "roadmap",
  "xp_achievement",
  "rewards_withdrawal",
  "career",
  "community",
  "mentorship",
];

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefsMap = {
  account_activity: { in_app: true, email: true, push: false },
  learning: { in_app: true, email: true, push: false },
  assessment: { in_app: true, email: true, push: false },
  roadmap: { in_app: true, email: true, push: false },
  xp_achievement: { in_app: true, email: false, push: false },
  rewards_withdrawal: { in_app: true, email: true, push: false },
  career: { in_app: true, email: true, push: false },
  community: { in_app: true, email: false, push: false },
  mentorship: { in_app: true, email: true, push: false },
};

export function normalizeNotificationPrefs(raw: Json | null | undefined): NotificationPrefsMap {
  const result: NotificationPrefsMap = { ...DEFAULT_NOTIFICATION_PREFS };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result;
  const obj = raw as Record<string, unknown>;
  for (const key of NOTIFICATION_CATEGORIES) {
    const entry = obj[key];
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const e = entry as Record<string, unknown>;
      result[key] = {
        in_app: typeof e.in_app === "boolean" ? e.in_app : DEFAULT_NOTIFICATION_PREFS[key].in_app,
        email: typeof e.email === "boolean" ? e.email : DEFAULT_NOTIFICATION_PREFS[key].email,
        push: typeof e.push === "boolean" ? e.push : DEFAULT_NOTIFICATION_PREFS[key].push,
      };
    }
  }
  return result;
}

export function normalizeTargetSkills(raw: Json | null | undefined): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === "string" && v.trim().length > 0);
}

function detectDeviceInfo(): {
  deviceLabel: string;
  browser: string;
  os: string;
  fingerprint: string;
} {
  if (typeof navigator === "undefined") {
    return { deviceLabel: "Web Browser", browser: "Unknown", os: "Unknown", fingerprint: "ssr" };
  }
  const ua = navigator.userAgent;
  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Microsoft Edge";
  else if (ua.includes("Chrome/")) browser = "Google Chrome";
  else if (ua.includes("Firefox/")) browser = "Mozilla Firefox";
  else if (ua.includes("Safari/")) browser = "Safari";

  let os = "Unknown OS";
  if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Mac OS X") || ua.includes("Macintosh")) os = "macOS";
  else if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
  else if (ua.includes("Linux")) os = "Linux";

  const isMobile = /Android|iPhone|iPad|Mobile/i.test(ua);
  const deviceLabel = `${isMobile ? "Mobile" : "Desktop"} · ${browser} (${os})`;

  let fp = "";
  try {
    fp = window.localStorage.getItem("mcj_device_fp") ?? "";
    if (!fp) {
      fp =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem("mcj_device_fp", fp);
    }
  } catch {
    fp = `${browser}-${os}`;
  }

  return { deviceLabel, browser, os, fingerprint: fp };
}

export function getCurrentDeviceFingerprint(): string {
  return detectDeviceInfo().fingerprint;
}

export const settingsService = {
  async getOrCreateSettings(userId: string): Promise<UserSettingsRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("user_settings")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (error) throw error;
    if (data) return data as UserSettingsRow;

    const { data: created, error: insertErr } = await supabase
      .from("user_settings")
      .insert({ user_id: userId })
      .select("*")
      .single();

    if (insertErr) throw insertErr;
    return created as UserSettingsRow;
  },

  async updateSettings(
    userId: string,
    patch: Database["public"]["Tables"]["user_settings"]["Update"],
  ): Promise<UserSettingsRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("user_settings")
      .upsert({ user_id: userId, ...patch }, { onConflict: "user_id" })
      .select("*")
      .single();

    if (error) throw error;
    return data as UserSettingsRow;
  },

  async saveUserInterests(userId: string, interests: string[]): Promise<string[]> {
    const supabase = getSupabaseClient();
    const clean = Array.from(new Set(interests.map((s) => s.trim()).filter(Boolean)));
    const { error: delErr } = await supabase.from("user_interests").delete().eq("user_id", userId);
    if (delErr) throw delErr;
    if (clean.length > 0) {
      const { error: insErr } = await supabase
        .from("user_interests")
        .insert(clean.map((interest_name) => ({ user_id: userId, interest_name })));
      if (insErr) throw insErr;
    }
    return clean;
  },

  async getPrivacyIntegrations(userId: string): Promise<{
    portfolioIsPublic: boolean;
    hasPortfolio: boolean;
    showOnLeaderboard: boolean;
  }> {
    const supabase = getSupabaseClient();
    const [portfolioRes, xpRes] = await Promise.all([
      supabase
        .from("portfolio_profiles")
        .select("id, is_public")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("user_xp_balances")
        .select("show_on_leaderboard")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

    if (portfolioRes.error) throw portfolioRes.error;
    if (xpRes.error) throw xpRes.error;

    return {
      portfolioIsPublic: portfolioRes.data?.is_public ?? false,
      hasPortfolio: Boolean(portfolioRes.data),
      showOnLeaderboard: xpRes.data?.show_on_leaderboard ?? true,
    };
  },

  async setPortfolioPublic(userId: string, isPublic: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from("portfolio_profiles")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!existing) {
      throw new Error("PORTFOLIO_NOT_CREATED");
    }

    const { error } = await supabase
      .from("portfolio_profiles")
      .update({ is_public: isPublic })
      .eq("user_id", userId);

    if (error) throw error;
  },

  async setLeaderboardVisibility(userId: string, visible: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    const { data: existing } = await supabase
      .from("user_xp_balances")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!existing) {
      // Nothing to update if XP balance not initialized yet; still safe
      return;
    }

    const { error } = await supabase
      .from("user_xp_balances")
      .update({ show_on_leaderboard: visible })
      .eq("user_id", userId);

    if (error) throw error;
  },

  async recordCurrentLoginActivity(): Promise<void> {
    try {
      const supabase = getSupabaseClient();
      const info = detectDeviceInfo();
      await supabase.rpc("log_user_login_activity", {
        _device_label: info.deviceLabel,
        _browser: info.browser,
        _os: info.os,
        _session_fingerprint: info.fingerprint,
      });
    } catch {
      // Non-blocking if migration 0009 hasn't been applied on remote DB yet
    }
  },

  async getLoginActivities(userId: string): Promise<LoginActivityRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("user_login_activities")
      .select("*")
      .eq("user_id", userId)
      .order("last_seen_at", { ascending: false })
      .limit(20);

    if (error) throw error;
    return (data ?? []) as LoginActivityRow[];
  },

  async revokeLoginActivity(userId: string, activityId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("user_login_activities")
      .update({ is_active: false, revoked_at: new Date().toISOString() })
      .eq("id", activityId)
      .eq("user_id", userId);
    if (error) throw error;
  },

  async revokeAllLoginActivities(userId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("user_login_activities")
      .update({ is_active: false, revoked_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("is_active", true);
    if (error) throw error;
  },

  async exportPersonalData(userId: string): Promise<Record<string, unknown>> {
    const supabase = getSupabaseClient();
    const [
      profileRes,
      interestsRes,
      settingsRes,
      attemptsRes,
      resultsRes,
      roadmapsRes,
      enrollmentsRes,
      submissionsRes,
      portfolioRes,
      certificatesRes,
      xpBalRes,
      xpTxRes,
      walletRes,
      rewardTxRes,
      withdrawalsRes,
      payoutMethodsRes,
      ticketsRes,
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_interests").select("interest_name, created_at").eq("user_id", userId),
      supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("assessment_attempts").select("*").eq("user_id", userId),
      supabase.from("assessment_results").select("*").eq("user_id", userId),
      supabase.from("user_roadmaps").select("*").eq("user_id", userId),
      supabase.from("enrollments").select("*").eq("user_id", userId),
      supabase.from("project_submissions").select("*").eq("user_id", userId),
      supabase.from("portfolio_profiles").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("certificates").select("*").eq("user_id", userId),
      supabase.from("user_xp_balances").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("xp_transactions").select("*").eq("user_id", userId),
      supabase.from("reward_wallets").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("reward_transactions").select("*").eq("user_id", userId),
      supabase.from("withdrawal_requests").select("*").eq("user_id", userId),
      // Only export masked payout fields — never encrypted account numbers
      supabase
        .from("payout_methods")
        .select("id, method_type, provider, account_name, account_number_masked, bank_code, is_primary, is_verified, is_active, created_at")
        .eq("user_id", userId),
      supabase.from("support_tickets").select("*").eq("user_id", userId),
    ]);

    return {
      exported_at: new Date().toISOString(),
      platform: "MyCareer Journey",
      profile: profileRes.data ?? null,
      interests: interestsRes.data ?? [],
      settings: settingsRes.data ?? null,
      assessment_attempts: attemptsRes.data ?? [],
      assessment_results: resultsRes.data ?? [],
      career_roadmaps: roadmapsRes.data ?? [],
      course_enrollments: enrollmentsRes.data ?? [],
      project_submissions: submissionsRes.data ?? [],
      portfolio: portfolioRes.data ?? null,
      certificates: certificatesRes.data ?? [],
      xp_balance: xpBalRes.data ?? null,
      xp_transactions: xpTxRes.data ?? [],
      reward_wallet: walletRes.data ?? null,
      reward_transactions: rewardTxRes.data ?? [],
      withdrawal_requests: withdrawalsRes.data ?? [],
      payout_methods_masked: payoutMethodsRes.data ?? [],
      support_tickets: ticketsRes.data ?? [],
    };
  },

  async getDeletionRequests(userId: string): Promise<DeletionRequestRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("account_deletion_requests")
      .select("*")
      .eq("user_id", userId)
      .order("requested_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as DeletionRequestRow[];
  },

  async requestAccountDeletion(userId: string, reason: string): Promise<DeletionRequestRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("account_deletion_requests")
      .insert({ user_id: userId, reason: reason.trim(), status: "pending" })
      .select("*")
      .single();
    if (error) throw error;
    return data as DeletionRequestRow;
  },

  async cancelAccountDeletion(userId: string, requestId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("account_deletion_requests")
      .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
      .eq("id", requestId)
      .eq("user_id", userId)
      .eq("status", "pending");
    if (error) throw error;
  },

  async getSupportTickets(userId: string): Promise<SupportTicketRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);
    if (error) throw error;
    return (data ?? []) as SupportTicketRow[];
  },

  async createSupportTicket(params: {
    userId: string;
    ticketType: "support" | "bug_report" | "feedback";
    subject: string;
    message: string;
  }): Promise<SupportTicketRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("support_tickets")
      .insert({
        user_id: params.userId,
        ticket_type: params.ticketType,
        subject: params.subject.trim(),
        message: params.message.trim(),
      })
      .select("*")
      .single();
    if (error) throw error;
    return data as SupportTicketRow;
  },

  // Reuse existing payout_methods table from My Rewards
  async listPayoutMethods(userId: string): Promise<PayoutMethodRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("payout_methods")
      .select("*")
      .eq("user_id", userId)
      .eq("is_active", true)
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as PayoutMethodRow[];
  },

  async setPrimaryPayoutMethod(methodId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc("set_primary_payout_method", {
      _payout_method_id: methodId,
    });
    if (error) throw error;
  },

  async updatePayoutMethod(params: {
    methodId: string;
    accountName: string;
    accountNumber?: string;
    bankCode?: string;
  }): Promise<PayoutMethodRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("update_payout_method", {
      _payout_method_id: params.methodId,
      _account_name: params.accountName.trim(),
      _account_number: params.accountNumber?.trim() || null,
      _bank_code: params.bankCode?.trim() || null,
    });
    if (error) throw error;
    return data as PayoutMethodRow;
  },
};
