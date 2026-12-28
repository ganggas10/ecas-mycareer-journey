import { getSupabaseClient } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/types/database";

export type XpRuleRow = Database["public"]["Tables"]["xp_rules"]["Row"];
export type XpBalanceRow = Database["public"]["Tables"]["user_xp_balances"]["Row"];
export type XpTransactionRow = Database["public"]["Tables"]["xp_transactions"]["Row"];
export type ExchangeRateRow = Database["public"]["Tables"]["reward_exchange_rates"]["Row"];
export type RewardSettingsRow = Database["public"]["Tables"]["reward_settings"]["Row"];
export type RewardWalletRow = Database["public"]["Tables"]["reward_wallets"]["Row"];
export type RewardTransactionRow = Database["public"]["Tables"]["reward_transactions"]["Row"];
export type PayoutMethodRow = Database["public"]["Tables"]["payout_methods"]["Row"];
export type WithdrawalRequestRow = Database["public"]["Tables"]["withdrawal_requests"]["Row"];
export type RewardAdminLogRow = Database["public"]["Tables"]["reward_admin_logs"]["Row"];
export type WebhookEventRow = Database["public"]["Tables"]["payout_webhook_events"]["Row"];

export interface AdminUserRewardRow {
  user_id: string;
  full_name: string;
  username: string | null;
  total_earned: number;
  available_xp: number;
  redeemed_xp: number;
  current_level: number;
  is_frozen: boolean;
  freeze_reason: string | null;
  available_balance: number;
  reserved_balance: number;
  lifetime_earned: number;
  lifetime_withdrawn: number;
  recent_xp_24h_count: number;
  is_suspicious: boolean;
  suspicious_flags: string[];
}

export interface AdminXpTransactionItem extends XpTransactionRow {
  user_name: string;
}

export interface AdminRewardTransactionItem extends RewardTransactionRow {
  user_name: string;
}

export interface AdminWithdrawalItem extends WithdrawalRequestRow {
  user_name: string;
  user_username: string | null;
  method_type: "ewallet" | "bank" | null;
  provider: string | null;
  bank_code: string | null;
  account_name: string | null;
  account_number_masked: string | null;
  account_number_decoded: string | null;
  is_user_frozen: boolean;
}

export interface AdminRewardLogItem extends RewardAdminLogRow {
  admin_name: string;
}

export interface AdminRewardsOverviewData {
  stats: {
    totalXpEarned: number;
    totalXpAvailable: number;
    totalXpRedeemed: number;
    totalWalletAvailable: number;
    totalWalletReserved: number;
    totalLifetimeWithdrawn: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsAmount: number;
    frozenAccountsCount: number;
    suspiciousAccountsCount: number;
  };
  users: AdminUserRewardRow[];
  recentXpTransactions: AdminXpTransactionItem[];
  recentExchangeTransactions: AdminRewardTransactionItem[];
  settings: RewardSettingsRow | null;
  activeRate: ExchangeRateRow | null;
}

export interface AdminWithdrawalsData {
  withdrawals: AdminWithdrawalItem[];
  settings: RewardSettingsRow | null;
  webhookEvents: WebhookEventRow[];
}

export interface AdminRewardSettingsData {
  rules: XpRuleRow[];
  rates: ExchangeRateRow[];
  settings: RewardSettingsRow | null;
}

export interface AdminRewardReportsData {
  logs: AdminRewardLogItem[];
  xpTransactions: AdminXpTransactionItem[];
  rewardTransactions: AdminRewardTransactionItem[];
  withdrawals: AdminWithdrawalItem[];
  summary: {
    totalXpTxCount: number;
    totalExchangeCount: number;
    totalExchangeRupiah: number;
    totalPaidWithdrawalsCount: number;
    totalPaidWithdrawalsNet: number;
    totalAdminFeesCollected: number;
    totalReversedWithdrawalsCount: number;
  };
}

function decodeAccountNumber(encoded: string | null | undefined, fallbackMasked: string | null): string | null {
  if (!encoded) return fallbackMasked;
  try {
    return atob(encoded);
  } catch {
    return fallbackMasked;
  }
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(headers: string[], rows: Array<Array<unknown>>): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}`;
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

async function writeRewardAdminLog(params: {
  adminId: string;
  action: string;
  entityType: string;
  entityId: string | null;
  oldValue: Json;
  newValue: Json;
  reason: string;
}): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.from("reward_admin_logs").insert({
    admin_id: params.adminId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    old_value: params.oldValue,
    new_value: params.newValue,
    reason: params.reason.trim(),
  });
  if (error) throw error;
}

export const adminRewardService = {
  async getOverview(): Promise<AdminRewardsOverviewData> {
    const supabase = getSupabaseClient();

    const [
      profilesRes,
      balancesRes,
      walletsRes,
      xpTxRes,
      rewardTxRes,
      withdrawalsRes,
      settingsRes,
      ratesRes,
    ] = await Promise.all([
      supabase.from("profiles").select("id, full_name, username").order("created_at", { ascending: false }),
      supabase.from("user_xp_balances").select("*"),
      supabase.from("reward_wallets").select("*"),
      supabase.from("xp_transactions").select("*").order("created_at", { ascending: false }).limit(150),
      supabase
        .from("reward_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(150),
      supabase.from("withdrawal_requests").select("*").order("requested_at", { ascending: false }).limit(150),
      supabase.from("reward_settings").select("*").eq("setting_key", "global").maybeSingle(),
      supabase
        .from("reward_exchange_rates")
        .select("*")
        .eq("is_active", true)
        .order("effective_from", { ascending: false })
        .limit(1),
    ]);

    if (profilesRes.error) throw profilesRes.error;
    if (balancesRes.error) throw balancesRes.error;
    if (walletsRes.error) throw walletsRes.error;
    if (xpTxRes.error) throw xpTxRes.error;
    if (rewardTxRes.error) throw rewardTxRes.error;
    if (withdrawalsRes.error) throw withdrawalsRes.error;
    if (settingsRes.error) throw settingsRes.error;
    if (ratesRes.error) throw ratesRes.error;

    const profiles = profilesRes.data ?? [];
    const balances = (balancesRes.data ?? []) as XpBalanceRow[];
    const wallets = (walletsRes.data ?? []) as RewardWalletRow[];
    const xpTxs = (xpTxRes.data ?? []) as XpTransactionRow[];
    const rewardTxs = (rewardTxRes.data ?? []) as RewardTransactionRow[];
    const withdrawals = (withdrawalsRes.data ?? []) as WithdrawalRequestRow[];
    const settings = (settingsRes.data as RewardSettingsRow | null) ?? null;
    const activeRate = ((ratesRes.data ?? [])[0] as ExchangeRateRow | undefined) ?? null;

    const profileMap = new Map(profiles.map((p) => [p.id, p]));
    const balanceMap = new Map(balances.map((b) => [b.user_id, b]));
    const walletMap = new Map(wallets.map((w) => [w.user_id, w]));

    // Count earn XP events in last 24h per user for real heuristic anomaly detection
    const cutoff24h = Date.now() - 24 * 60 * 60 * 1000;
    const earn24hCount = new Map<string, number>();
    for (const tx of xpTxs) {
      if (tx.transaction_type === "earn" && new Date(tx.created_at).getTime() >= cutoff24h) {
        earn24hCount.set(tx.user_id, (earn24hCount.get(tx.user_id) ?? 0) + 1);
      }
    }

    const dailyThreshold = Number(settings?.max_daily_withdrawal ?? 1000000) * 0.8;
    const highWithdrawalUsers = new Set<string>();
    for (const w of withdrawals) {
      if (
        ["requested", "under_review", "approved", "processing"].includes(w.status) &&
        Number(w.amount) >= dailyThreshold
      ) {
        highWithdrawalUsers.add(w.user_id);
      }
    }

    const users: AdminUserRewardRow[] = profiles.map((p) => {
      const b = balanceMap.get(p.id);
      const w = walletMap.get(p.id);
      const recentCount = earn24hCount.get(p.id) ?? 0;
      const flags: string[] = [];
      if (b?.is_frozen) flags.push("frozen");
      if (recentCount >= 8) flags.push("high_xp_velocity");
      if (highWithdrawalUsers.has(p.id)) flags.push("large_pending_withdrawal");

      return {
        user_id: p.id,
        full_name: p.full_name || "User",
        username: p.username,
        total_earned: b?.total_earned ?? 0,
        available_xp: b?.available_xp ?? 0,
        redeemed_xp: b?.redeemed_xp ?? 0,
        current_level: b?.current_level ?? 1,
        is_frozen: b?.is_frozen ?? false,
        freeze_reason: b?.freeze_reason ?? null,
        available_balance: Number(w?.available_balance ?? 0),
        reserved_balance: Number(w?.reserved_balance ?? 0),
        lifetime_earned: Number(w?.lifetime_earned ?? 0),
        lifetime_withdrawn: Number(w?.lifetime_withdrawn ?? 0),
        recent_xp_24h_count: recentCount,
        is_suspicious: flags.length > 0,
        suspicious_flags: flags,
      };
    });

    users.sort((a, b) => {
      if (a.is_suspicious !== b.is_suspicious) return a.is_suspicious ? -1 : 1;
      return b.total_earned - a.total_earned;
    });

    const pendingWithdrawals = withdrawals.filter((w) =>
      ["requested", "under_review", "approved", "processing"].includes(w.status),
    );

    const stats = {
      totalXpEarned: balances.reduce((sum, b) => sum + b.total_earned, 0),
      totalXpAvailable: balances.reduce((sum, b) => sum + b.available_xp, 0),
      totalXpRedeemed: balances.reduce((sum, b) => sum + b.redeemed_xp, 0),
      totalWalletAvailable: wallets.reduce((sum, w) => sum + Number(w.available_balance), 0),
      totalWalletReserved: wallets.reduce((sum, w) => sum + Number(w.reserved_balance), 0),
      totalLifetimeWithdrawn: wallets.reduce((sum, w) => sum + Number(w.lifetime_withdrawn), 0),
      pendingWithdrawalsCount: pendingWithdrawals.length,
      pendingWithdrawalsAmount: pendingWithdrawals.reduce((sum, w) => sum + Number(w.amount), 0),
      frozenAccountsCount: balances.filter((b) => b.is_frozen).length,
      suspiciousAccountsCount: users.filter((u) => u.is_suspicious).length,
    };

    const recentXpTransactions: AdminXpTransactionItem[] = xpTxs.slice(0, 50).map((tx) => ({
      ...tx,
      user_name: profileMap.get(tx.user_id)?.full_name || tx.user_id.slice(0, 8),
    }));

    const recentExchangeTransactions: AdminRewardTransactionItem[] = rewardTxs
      .filter((tx) => tx.transaction_type === "xp_exchange")
      .slice(0, 50)
      .map((tx) => ({
        ...tx,
        user_name: profileMap.get(tx.user_id)?.full_name || tx.user_id.slice(0, 8),
      }));

    return {
      stats,
      users,
      recentXpTransactions,
      recentExchangeTransactions,
      settings,
      activeRate,
    };
  },

  async getWithdrawals(): Promise<AdminWithdrawalsData> {
    const supabase = getSupabaseClient();
    const [withdrawalsRes, profilesRes, methodsRes, balancesRes, settingsRes, webhooksRes] =
      await Promise.all([
        supabase
          .from("withdrawal_requests")
          .select("*")
          .order("requested_at", { ascending: false })
          .limit(200),
        supabase.from("profiles").select("id, full_name, username"),
        supabase.from("payout_methods").select("*"),
        supabase.from("user_xp_balances").select("user_id, is_frozen"),
        supabase.from("reward_settings").select("*").eq("setting_key", "global").maybeSingle(),
        supabase
          .from("payout_webhook_events")
          .select("*")
          .order("processed_at", { ascending: false })
          .limit(50),
      ]);

    if (withdrawalsRes.error) throw withdrawalsRes.error;
    if (profilesRes.error) throw profilesRes.error;
    if (methodsRes.error) throw methodsRes.error;
    if (balancesRes.error) throw balancesRes.error;
    if (settingsRes.error) throw settingsRes.error;
    if (webhooksRes.error) throw webhooksRes.error;

    const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
    const methodMap = new Map(((methodsRes.data ?? []) as PayoutMethodRow[]).map((m) => [m.id, m]));
    const frozenMap = new Map((balancesRes.data ?? []).map((b) => [b.user_id, b.is_frozen]));

    const withdrawals: AdminWithdrawalItem[] = ((withdrawalsRes.data ?? []) as WithdrawalRequestRow[]).map(
      (w) => {
        const profile = profileMap.get(w.user_id);
        const method = methodMap.get(w.payout_method_id);
        return {
          ...w,
          amount: Number(w.amount),
          admin_fee: Number(w.admin_fee),
          net_amount: Number(w.net_amount),
          user_name: profile?.full_name || w.user_id.slice(0, 8),
          user_username: profile?.username ?? null,
          method_type: method?.method_type ?? null,
          provider: method?.provider ?? null,
          bank_code: method?.bank_code ?? null,
          account_name: method?.account_name ?? null,
          account_number_masked: method?.account_number_masked ?? null,
          account_number_decoded: decodeAccountNumber(
            method?.account_number_encrypted,
            method?.account_number_masked ?? null,
          ),
          is_user_frozen: frozenMap.get(w.user_id) ?? false,
        };
      },
    );

    return {
      withdrawals,
      settings: (settingsRes.data as RewardSettingsRow | null) ?? null,
      webhookEvents: (webhooksRes.data ?? []) as WebhookEventRow[],
    };
  },

  async processWithdrawal(params: {
    withdrawalId: string;
    newStatus: "under_review" | "approved" | "processing" | "paid" | "rejected" | "cancelled";
    referenceNumber?: string;
    reason?: string;
  }): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc("admin_process_withdrawal", {
      _withdrawal_id: params.withdrawalId,
      _new_status: params.newStatus,
      _reference_number: params.referenceNumber?.trim() || null,
      _reason: params.reason?.trim() || null,
    });
    if (error) throw error;
  },

  async adjustUserXp(params: {
    targetUserId: string;
    xpDelta: number;
    reason: string;
  }): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc("admin_adjust_xp", {
      _target_user_id: params.targetUserId,
      _xp_delta: params.xpDelta,
      _reason: params.reason.trim(),
    });
    if (error) throw error;
  },

  async setUserFreeze(params: {
    targetUserId: string;
    isFrozen: boolean;
    reason: string;
  }): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc("admin_set_reward_freeze", {
      _target_user_id: params.targetUserId,
      _is_frozen: params.isFrozen,
      _reason: params.reason.trim(),
    });
    if (error) throw error;
  },

  async getSettingsData(): Promise<AdminRewardSettingsData> {
    const supabase = getSupabaseClient();
    const [rulesRes, ratesRes, settingsRes] = await Promise.all([
      supabase.from("xp_rules").select("*").order("category").order("activity_code"),
      supabase.from("reward_exchange_rates").select("*").order("effective_from", { ascending: false }),
      supabase.from("reward_settings").select("*").eq("setting_key", "global").maybeSingle(),
    ]);

    if (rulesRes.error) throw rulesRes.error;
    if (ratesRes.error) throw ratesRes.error;
    if (settingsRes.error) throw settingsRes.error;

    return {
      rules: (rulesRes.data ?? []) as XpRuleRow[],
      rates: (ratesRes.data ?? []) as ExchangeRateRow[],
      settings: (settingsRes.data as RewardSettingsRow | null) ?? null,
    };
  },

  async updateXpRule(params: {
    adminId: string;
    rule: XpRuleRow;
    xpAmount: number;
    maxAwards: number | null;
    frequency: string;
    isActive: boolean;
    reason: string;
  }): Promise<void> {
    if (params.reason.trim().length < 3) {
      throw new Error("Alasan perubahan wajib diisi (minimal 3 karakter).");
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("xp_rules")
      .update({
        xp_amount: params.xpAmount,
        max_awards: params.maxAwards,
        frequency: params.frequency,
        is_active: params.isActive,
      })
      .eq("id", params.rule.id);

    if (error) throw error;

    await writeRewardAdminLog({
      adminId: params.adminId,
      action: "update_xp_rule",
      entityType: "xp_rules",
      entityId: params.rule.id,
      oldValue: {
        activity_code: params.rule.activity_code,
        xp_amount: params.rule.xp_amount,
        max_awards: params.rule.max_awards,
        frequency: params.rule.frequency,
        is_active: params.rule.is_active,
      },
      newValue: {
        activity_code: params.rule.activity_code,
        xp_amount: params.xpAmount,
        max_awards: params.maxAwards,
        frequency: params.frequency,
        is_active: params.isActive,
      },
      reason: params.reason,
    });
  },

  async publishExchangeRate(params: {
    adminId: string;
    xpAmount: number;
    rupiahAmount: number;
    effectiveFrom: string;
    reason: string;
  }): Promise<void> {
    if (params.xpAmount <= 0 || params.rupiahAmount <= 0) {
      throw new Error("Nilai XP dan Rupiah harus lebih dari 0.");
    }
    if (params.reason.trim().length < 3) {
      throw new Error("Alasan perubahan kurs wajib diisi (minimal 3 karakter).");
    }

    const supabase = getSupabaseClient();
    const { data: activeRates, error: activeErr } = await supabase
      .from("reward_exchange_rates")
      .select("*")
      .eq("is_active", true);
    if (activeErr) throw activeErr;

    const effectiveIso = new Date(params.effectiveFrom).toISOString();

    if ((activeRates ?? []).length > 0) {
      const { error: deactErr } = await supabase
        .from("reward_exchange_rates")
        .update({ is_active: false, effective_until: effectiveIso })
        .eq("is_active", true);
      if (deactErr) throw deactErr;
    }

    const { data: inserted, error: insErr } = await supabase
      .from("reward_exchange_rates")
      .insert({
        xp_amount: params.xpAmount,
        rupiah_amount: params.rupiahAmount,
        effective_from: effectiveIso,
        is_active: true,
      })
      .select("*")
      .single();
    if (insErr) throw insErr;

    const prev = (activeRates ?? [])[0] as ExchangeRateRow | undefined;
    await writeRewardAdminLog({
      adminId: params.adminId,
      action: "publish_exchange_rate",
      entityType: "reward_exchange_rates",
      entityId: inserted.id,
      oldValue: prev
        ? { xp_amount: prev.xp_amount, rupiah_amount: Number(prev.rupiah_amount) }
        : {},
      newValue: {
        xp_amount: params.xpAmount,
        rupiah_amount: params.rupiahAmount,
        effective_from: effectiveIso,
      },
      reason: params.reason,
    });
  },

  async updateRewardSettings(params: {
    adminId: string;
    previous: RewardSettingsRow;
    updates: {
      min_exchange_xp: number;
      min_withdrawal_amount: number;
      max_daily_withdrawal: number;
      max_monthly_withdrawal: number;
      admin_fee: number;
      estimated_payout_days: string;
      payout_mode: "manual" | "provider_sandbox" | "provider_live";
    };
    reason: string;
  }): Promise<void> {
    if (params.reason.trim().length < 3) {
      throw new Error("Alasan perubahan pengaturan wajib diisi (minimal 3 karakter).");
    }

    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("reward_settings")
      .update(params.updates)
      .eq("setting_key", "global");

    if (error) throw error;

    await writeRewardAdminLog({
      adminId: params.adminId,
      action: "update_reward_settings",
      entityType: "reward_settings",
      entityId: params.previous.id,
      oldValue: {
        min_exchange_xp: params.previous.min_exchange_xp,
        min_withdrawal_amount: Number(params.previous.min_withdrawal_amount),
        max_daily_withdrawal: Number(params.previous.max_daily_withdrawal),
        max_monthly_withdrawal: Number(params.previous.max_monthly_withdrawal),
        admin_fee: Number(params.previous.admin_fee),
        estimated_payout_days: params.previous.estimated_payout_days,
        payout_mode: params.previous.payout_mode,
      },
      newValue: params.updates,
      reason: params.reason,
    });
  },

  async getReportsData(): Promise<AdminRewardReportsData> {
    const supabase = getSupabaseClient();
    const [logsRes, xpTxRes, rewardTxRes, withdrawalsData, profilesRes] = await Promise.all([
      supabase
        .from("reward_admin_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      supabase.from("xp_transactions").select("*").order("created_at", { ascending: false }).limit(500),
      supabase
        .from("reward_transactions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      this.getWithdrawals(),
      supabase.from("profiles").select("id, full_name"),
    ]);

    if (logsRes.error) throw logsRes.error;
    if (xpTxRes.error) throw xpTxRes.error;
    if (rewardTxRes.error) throw rewardTxRes.error;
    if (profilesRes.error) throw profilesRes.error;

    const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p.full_name || "User"]));

    const logs: AdminRewardLogItem[] = ((logsRes.data ?? []) as RewardAdminLogRow[]).map((log) => ({
      ...log,
      admin_name: profileMap.get(log.admin_id) || log.admin_id.slice(0, 8),
    }));

    const xpTransactions: AdminXpTransactionItem[] = ((xpTxRes.data ?? []) as XpTransactionRow[]).map(
      (tx) => ({
        ...tx,
        user_name: profileMap.get(tx.user_id) || tx.user_id.slice(0, 8),
      }),
    );

    const rewardTransactions: AdminRewardTransactionItem[] = (
      (rewardTxRes.data ?? []) as RewardTransactionRow[]
    ).map((tx) => ({
      ...tx,
      amount: Number(tx.amount),
      user_name: profileMap.get(tx.user_id) || tx.user_id.slice(0, 8),
    }));

    const exchanges = rewardTransactions.filter((t) => t.transaction_type === "xp_exchange");
    const paidWithdrawals = withdrawalsData.withdrawals.filter((w) => w.status === "paid");
    const reversedWithdrawals = withdrawalsData.withdrawals.filter((w) =>
      ["rejected", "cancelled"].includes(w.status),
    );

    return {
      logs,
      xpTransactions,
      rewardTransactions,
      withdrawals: withdrawalsData.withdrawals,
      summary: {
        totalXpTxCount: xpTransactions.length,
        totalExchangeCount: exchanges.length,
        totalExchangeRupiah: exchanges.reduce((s, t) => s + Number(t.amount), 0),
        totalPaidWithdrawalsCount: paidWithdrawals.length,
        totalPaidWithdrawalsNet: paidWithdrawals.reduce((s, w) => s + Number(w.net_amount), 0),
        totalAdminFeesCollected: paidWithdrawals.reduce((s, w) => s + Number(w.admin_fee), 0),
        totalReversedWithdrawalsCount: reversedWithdrawals.length,
      },
    };
  },
};
