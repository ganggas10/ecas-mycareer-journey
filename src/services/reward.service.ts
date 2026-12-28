import { getSupabaseClient } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type XpRuleRow = Database["public"]["Tables"]["xp_rules"]["Row"];
export type UserXpBalanceRow = Database["public"]["Tables"]["user_xp_balances"]["Row"];
export type XpTransactionRow = Database["public"]["Tables"]["xp_transactions"]["Row"];
export type RewardExchangeRateRow = Database["public"]["Tables"]["reward_exchange_rates"]["Row"];
export type RewardSettingsRow = Database["public"]["Tables"]["reward_settings"]["Row"];
export type RewardWalletRow = Database["public"]["Tables"]["reward_wallets"]["Row"];
export type RewardTransactionRow = Database["public"]["Tables"]["reward_transactions"]["Row"];
export type PayoutMethodRow = Database["public"]["Tables"]["payout_methods"]["Row"];
export type WithdrawalRequestRow = Database["public"]["Tables"]["withdrawal_requests"]["Row"];
export type UserBadgeRow = Database["public"]["Tables"]["user_badges"]["Row"];

export type XpActivityStatus =
  | "available"
  | "in_progress"
  | "waiting_approval"
  | "completed"
  | "reward_claimed";

export interface XpCenterActivityItem {
  rule: XpRuleRow;
  status: XpActivityStatus;
  progressPercent: number;
  claimableRefId: string | null;
  claimedCount: number;
}

export interface UserRewardsOverview {
  xpBalance: {
    total_earned: number;
    available_xp: number;
    redeemed_xp: number;
    current_level: number;
    is_frozen: boolean;
    freeze_reason: string | null;
    show_on_leaderboard: boolean;
  };
  wallet: {
    available_balance: number;
    reserved_balance: number;
    lifetime_earned: number;
    lifetime_withdrawn: number;
  };
  activeRate: RewardExchangeRateRow | null;
  settings: RewardSettingsRow;
  rules: XpRuleRow[];
  activities: XpCenterActivityItem[];
  xpTransactions: XpTransactionRow[];
  rewardTransactions: RewardTransactionRow[];
  payoutMethods: PayoutMethodRow[];
  withdrawals: WithdrawalRequestRow[];
  badges: UserBadgeRow[];
}

export interface LeaderboardEntry {
  rank_position: number;
  display_name: string;
  avatar_url: string | null;
  current_level: number;
  period_xp: number;
  is_current_user: boolean;
}

export type LevelTierKey = "beginner" | "explorer" | "achiever" | "professional" | "expert";

export function getLevelTierInfo(level: number, totalEarned: number): {
  tierKey: LevelTierKey;
  nextLevelXp: number;
  progressPercent: number;
} {
  let tierKey: LevelTierKey = "beginner";
  if (level >= 31) tierKey = "expert";
  else if (level >= 21) tierKey = "professional";
  else if (level >= 11) tierKey = "achiever";
  else if (level >= 6) tierKey = "explorer";

  // Match calculate_xp_level() step thresholds
  let floorXp = 0;
  let stepXp = 250;
  if (level <= 5) {
    floorXp = (level - 1) * 250;
    stepXp = 250;
  } else if (level <= 10) {
    floorXp = 1000 + (level - 6) * 300;
    stepXp = 300;
  } else if (level <= 20) {
    floorXp = 2500 + (level - 11) * 500;
    stepXp = 500;
  } else if (level <= 30) {
    floorXp = 7500 + (level - 21) * 1000;
    stepXp = 1000;
  } else {
    floorXp = 17500 + (level - 31) * 1500;
    stepXp = 1500;
  }

  const nextLevelXp = floorXp + stepXp;
  const progressPercent = Math.max(
    0,
    Math.min(100, Math.round(((totalEarned - floorXp) / stepXp) * 100)),
  );
  return { tierKey, nextLevelXp, progressPercent };
}

const DEFAULT_SETTINGS: RewardSettingsRow = {
  id: "default",
  setting_key: "global",
  min_exchange_xp: 5000,
  min_withdrawal_amount: 25000,
  max_daily_withdrawal: 1000000,
  max_monthly_withdrawal: 5000000,
  admin_fee: 2500,
  estimated_payout_days: "1-3 hari kerja / 1-3 business days",
  payout_mode: "manual",
  require_exchange_approval: false,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

export const rewardService = {
  /**
   * Non-blocking helper invoked by verified app flows (lesson complete, roadmap milestone,
   * assessment submit, portfolio item publish, profile update).
   * Server-side RPC validates completion strictly in PostgreSQL — never trusts client claims.
   */
  async tryClaimVerifiedXp(activityCode: string, referenceId?: string | null): Promise<void> {
    try {
      const supabase = getSupabaseClient();
      await supabase.rpc("claim_verified_activity_xp", {
        _activity_code: activityCode,
        _reference_id: referenceId ?? null,
      });
    } catch {
      // Silently ignore if migration isn't applied yet or activity not yet 100% eligible
    }
  },

  async claimVerifiedXp(activityCode: string, referenceId?: string | null) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("claim_verified_activity_xp", {
      _activity_code: activityCode,
      _reference_id: referenceId ?? null,
    });
    if (error) throw error;
    return data as {
      awarded?: boolean;
      duplicate?: boolean;
      capped?: boolean;
      xp_amount?: number;
      available_xp?: number;
      total_earned?: number;
      level?: number;
      leveled_up?: boolean;
    };
  },

  async getUserRewardsOverview(userId: string): Promise<UserRewardsOverview> {
    const supabase = getSupabaseClient();

    const [
      xpBalRes,
      walletRes,
      rulesRes,
      rateRes,
      settingsRes,
      xpTxRes,
      rewardTxRes,
      methodsRes,
      withdrawalsRes,
      badgesRes,
      // Real verification sources for XP Center progress & claimable status
      profileRes,
      interestsRes,
      attemptsRes,
      roadmapsRes,
      lessonsRes,
      enrollRes,
      subsRes,
      portfolioRes,
      certsRes,
    ] = await Promise.all([
      supabase.from("user_xp_balances").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("reward_wallets").select("*").eq("user_id", userId).maybeSingle(),
      supabase
        .from("xp_rules")
        .select("*")
        .eq("is_active", true)
        .order("category", { ascending: true })
        .order("xp_amount", { ascending: false }),
      supabase
        .from("reward_exchange_rates")
        .select("*")
        .eq("is_active", true)
        .order("effective_from", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase.from("reward_settings").select("*").eq("setting_key", "global").maybeSingle(),
      supabase
        .from("xp_transactions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("reward_transactions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("payout_methods")
        .select("*")
        .eq("user_id", userId)
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("withdrawal_requests")
        .select("*")
        .eq("user_id", userId)
        .order("requested_at", { ascending: false })
        .limit(50),
      supabase
        .from("user_badges")
        .select("*")
        .eq("user_id", userId)
        .order("earned_at", { ascending: false }),
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_interests").select("id").eq("user_id", userId),
      supabase
        .from("assessment_attempts")
        .select("id, status")
        .eq("user_id", userId)
        .eq("status", "completed"),
      supabase.from("user_roadmaps").select("id").eq("user_id", userId).limit(1),
      supabase
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", userId)
        .eq("completed", true),
      supabase.from("enrollments").select("course_id, status, progress_percentage").eq("user_id", userId),
      supabase.from("project_submissions").select("id, status").eq("user_id", userId),
      supabase.from("portfolio_profiles").select("id").eq("user_id", userId).maybeSingle(),
      supabase.from("certificates").select("id").eq("user_id", userId),
    ]);

    if (rulesRes.error) throw rulesRes.error;
    if (xpBalRes.error) throw xpBalRes.error;
    if (walletRes.error) throw walletRes.error;

    // Fetch roadmap milestones & public portfolio items if parent rows exist
    let completedMilestoneIds: string[] = [];
    if (roadmapsRes.data && roadmapsRes.data.length > 0) {
      const { data: ms } = await supabase
        .from("roadmap_milestones")
        .select("id, status")
        .eq("roadmap_id", roadmapsRes.data[0].id)
        .eq("status", "completed");
      completedMilestoneIds = (ms ?? []).map((m) => m.id);
    }

    let publicPortfolioItemIds: string[] = [];
    if (portfolioRes.data?.id) {
      const { data: pItems } = await supabase
        .from("portfolio_items")
        .select("id")
        .eq("portfolio_id", portfolioRes.data.id)
        .eq("is_public", true);
      publicPortfolioItemIds = (pItems ?? []).map((i) => i.id);
    }

    const xpTransactions = (xpTxRes.data ?? []) as XpTransactionRow[];
    const claimedKeys = new Set(
      xpTransactions
        .filter((tx) => tx.transaction_type === "earn" && tx.status === "approved")
        .map((tx) => `${tx.activity_code}:${tx.reference_id ?? "once"}`),
    );
    const claimedCountByCode = new Map<string, number>();
    for (const tx of xpTransactions) {
      if (tx.transaction_type === "earn" && tx.status === "approved") {
        claimedCountByCode.set(tx.activity_code, (claimedCountByCode.get(tx.activity_code) ?? 0) + 1);
      }
    }

    // Evaluate real completion & claimability for each XP rule
    const p = profileRes.data;
    const profileReady = Boolean(
      p?.onboarding_completed &&
        p?.full_name?.trim() &&
        p?.education_level?.trim() &&
        p?.occupation?.trim() &&
        p?.location?.trim() &&
        p?.career_goal?.trim() &&
        (interestsRes.data?.length ?? 0) > 0,
    );

    const completedAttempts = (attemptsRes.data ?? []).map((a) => a.id);
    const completedLessons = (lessonsRes.data ?? []).map((l) => l.lesson_id);
    const completedCourses = (enrollRes.data ?? [])
      .filter((e) => e.status === "completed" || Number(e.progress_percentage) >= 100)
      .map((e) => e.course_id);
    const allSubs = subsRes.data ?? [];
    const approvedSubs = allSubs.filter((s) => s.status === "approved").map((s) => s.id);
    const waitingSubs = allSubs.filter(
      (s) => s.status === "submitted" || s.status === "under_review",
    );
    const certIds = (certsRes.data ?? []).map((c) => c.id);

    const rules = (rulesRes.data ?? []) as XpRuleRow[];
    const activities: XpCenterActivityItem[] = rules.map((rule) => {
      const code = rule.activity_code;
      const claimedCount = claimedCountByCode.get(code) ?? 0;

      let status: XpActivityStatus = "available";
      let progressPercent = 0;
      let claimableRefId: string | null = null;

      if (code === "profile_complete") {
        if (claimedKeys.has("profile_complete:once")) {
          status = "reward_claimed";
          progressPercent = 100;
        } else if (profileReady) {
          status = "completed";
          progressPercent = 100;
          claimableRefId = null;
        } else {
          status = "in_progress";
          progressPercent = 50;
        }
      } else if (code === "assessment_complete") {
        const unclaimed = completedAttempts.find((id) => !claimedKeys.has(`assessment_complete:${id}`));
        if (unclaimed) {
          status = "completed";
          progressPercent = 100;
          claimableRefId = unclaimed;
        } else if (claimedCount > 0) {
          status = "reward_claimed";
          progressPercent = 100;
        }
      } else if (code === "roadmap_milestone") {
        const unclaimed = completedMilestoneIds.find(
          (id) => !claimedKeys.has(`roadmap_milestone:${id}`),
        );
        if (unclaimed) {
          status = "completed";
          progressPercent = 100;
          claimableRefId = unclaimed;
        } else if (claimedCount > 0) {
          status = "reward_claimed";
          progressPercent = Math.min(100, Math.round((claimedCount / 8) * 100));
        }
      } else if (code === "lesson_complete") {
        const unclaimed = completedLessons.find((id) => !claimedKeys.has(`lesson_complete:${id}`));
        if (unclaimed) {
          status = "completed";
          progressPercent = 100;
          claimableRefId = unclaimed;
        } else if (claimedCount > 0) {
          status = "reward_claimed";
          progressPercent = 100;
        }
      } else if (code === "course_complete") {
        const unclaimed = completedCourses.find((id) => !claimedKeys.has(`course_complete:${id}`));
        if (unclaimed) {
          status = "completed";
          progressPercent = 100;
          claimableRefId = unclaimed;
        } else if (claimedCount > 0) {
          status = "reward_claimed";
          progressPercent = 100;
        } else if ((enrollRes.data?.length ?? 0) > 0) {
          status = "in_progress";
          progressPercent = Math.round(
            Math.max(...(enrollRes.data ?? []).map((e) => Number(e.progress_percentage) || 0)),
          );
        }
      } else if (code === "project_approved") {
        const unclaimed = approvedSubs.find((id) => !claimedKeys.has(`project_approved:${id}`));
        if (unclaimed) {
          status = "completed";
          progressPercent = 100;
          claimableRefId = unclaimed;
        } else if (waitingSubs.length > 0) {
          status = "waiting_approval";
          progressPercent = 75;
        } else if (claimedCount > 0) {
          status = "reward_claimed";
          progressPercent = 100;
        }
      } else if (code === "portfolio_approved") {
        const unclaimed = publicPortfolioItemIds.find(
          (id) => !claimedKeys.has(`portfolio_approved:${id}`),
        );
        if (unclaimed) {
          status = "completed";
          progressPercent = 100;
          claimableRefId = unclaimed;
        } else if (claimedCount > 0) {
          status = "reward_claimed";
          progressPercent = 100;
        }
      } else if (code === "certificate_earned") {
        const unclaimed = certIds.find((id) => !claimedKeys.has(`certificate_earned:${id}`));
        if (unclaimed) {
          status = "completed";
          progressPercent = 100;
          claimableRefId = unclaimed;
        } else if (claimedCount > 0) {
          status = "reward_claimed";
          progressPercent = 100;
        }
      } else if (claimedCount > 0) {
        status = "reward_claimed";
        progressPercent = 100;
      }

      return { rule, status, progressPercent, claimableRefId, claimedCount };
    });

    const xb = xpBalRes.data as UserXpBalanceRow | null;
    const wl = walletRes.data as RewardWalletRow | null;

    return {
      xpBalance: {
        total_earned: xb?.total_earned ?? 0,
        available_xp: xb?.available_xp ?? 0,
        redeemed_xp: xb?.redeemed_xp ?? 0,
        current_level: xb?.current_level ?? 1,
        is_frozen: xb?.is_frozen ?? false,
        freeze_reason: xb?.freeze_reason ?? null,
        show_on_leaderboard: xb?.show_on_leaderboard ?? true,
      },
      wallet: {
        available_balance: Number(wl?.available_balance ?? 0),
        reserved_balance: Number(wl?.reserved_balance ?? 0),
        lifetime_earned: Number(wl?.lifetime_earned ?? 0),
        lifetime_withdrawn: Number(wl?.lifetime_withdrawn ?? 0),
      },
      activeRate: (rateRes.data as RewardExchangeRateRow | null) ?? null,
      settings: (settingsRes.data as RewardSettingsRow | null) ?? DEFAULT_SETTINGS,
      rules,
      activities,
      xpTransactions,
      rewardTransactions: (rewardTxRes.data ?? []) as RewardTransactionRow[],
      payoutMethods: (methodsRes.data ?? []) as PayoutMethodRow[],
      withdrawals: (withdrawalsRes.data ?? []) as WithdrawalRequestRow[],
      badges: (badgesRes.data ?? []) as UserBadgeRow[],
    };
  },

  async exchangeXpToRupiah(xpAmount: number) {
    const supabase = getSupabaseClient();
    const idempotencyKey = `exch-${crypto.randomUUID()}`;
    const { data, error } = await supabase.rpc("exchange_xp_to_rupiah", {
      _xp_to_exchange: xpAmount,
      _idempotency_key: idempotencyKey,
    });
    if (error) throw error;
    return data as {
      duplicate: boolean;
      transaction_id: string;
      xp_spent: number;
      rupiah_amount: number;
      available_xp: number;
      available_balance: number;
    };
  },

  async savePayoutMethod(params: {
    methodType: "ewallet" | "bank";
    provider: "gopay" | "dana" | "ovo" | "shopeepay" | "bank_transfer";
    accountName: string;
    accountNumber: string;
    bankCode?: string | null;
  }): Promise<PayoutMethodRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("save_payout_method", {
      _method_type: params.methodType,
      _provider: params.provider,
      _account_name: params.accountName,
      _account_number: params.accountNumber,
      _bank_code: params.bankCode ?? null,
    });
    if (error) throw error;
    return data as PayoutMethodRow;
  },

  async deactivatePayoutMethod(methodId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("payout_methods")
      .update({ is_active: false })
      .eq("id", methodId);
    if (error) throw error;
  },

  async requestWithdrawal(payoutMethodId: string, amount: number) {
    const supabase = getSupabaseClient();
    const idempotencyKey = `wd-${crypto.randomUUID()}`;
    const { data, error } = await supabase.rpc("request_reward_withdrawal", {
      _payout_method_id: payoutMethodId,
      _amount: amount,
      _idempotency_key: idempotencyKey,
    });
    if (error) throw error;
    return data as {
      duplicate: boolean;
      withdrawal_id: string;
      status: string;
      amount: number;
      admin_fee: number;
      net_amount: number;
      available_balance: number;
      reserved_balance: number;
    };
  },

  async setLeaderboardPrivacy(userId: string, showOnLeaderboard: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("user_xp_balances")
      .update({ show_on_leaderboard: showOnLeaderboard })
      .eq("user_id", userId);
    if (error) throw error;
  },

  async getLeaderboard(period: "weekly" | "monthly" = "monthly"): Promise<LeaderboardEntry[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("get_xp_leaderboard", {
      _period: period,
      _limit: 20,
    });
    if (error) throw error;
    return (data ?? []) as LeaderboardEntry[];
  },
};
