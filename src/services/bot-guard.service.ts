import { supabase } from "@/integrations/supabase/client";

export type AuthGuardAction = "login" | "register" | "forgot_password";

export interface BotGuardStatus {
  allowed: boolean;
  reason?: string;
  recentBlocks: number;
  retryAfterSeconds: number;
}

const FINGERPRINT_KEY = "mcj_client_guard_fp";

export function getClientFingerprint(): string {
  if (typeof window === "undefined") return "server-client";
  try {
    const existing = window.localStorage.getItem(FINGERPRINT_KEY);
    if (existing && existing.length >= 12) return existing;
    const raw = [
      navigator.userAgent.slice(0, 64),
      navigator.language || "id",
      `${window.screen?.width ?? 0}x${window.screen?.height ?? 0}`,
      Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Jakarta",
      Math.random().toString(36).slice(2, 10),
    ].join("|");
    // Simple deterministic hex hash
    let h1 = 0x811c9dc5;
    for (let i = 0; i < raw.length; i++) {
      h1 ^= raw.charCodeAt(i);
      h1 = Math.imul(h1, 0x01000193);
    }
    const fp = `mcj-${(h1 >>> 0).toString(16)}-${Date.now().toString(36)}`;
    window.localStorage.setItem(FINGERPRINT_KEY, fp);
    return fp;
  } catch {
    return `mcj-anon-${Date.now().toString(36)}`;
  }
}

export async function hashEmailForGuard(email: string): Promise<string | null> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const encoded = new TextEncoder().encode(normalized);
      const buf = await crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // Fallback below
  }
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    hash = (hash << 5) - hash + normalized.charCodeAt(i);
    hash |= 0;
  }
  return `h-${Math.abs(hash).toString(16)}`;
}

export function detectAutomatedBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { webdriver?: boolean };
  if (nav.webdriver === true) return true;
  const ua = (navigator.userAgent || "").toLowerCase();
  if (
    ua.includes("headlesschrome") ||
    ua.includes("phantomjs") ||
    ua.includes("selenium") ||
    ua.includes("puppeteer") ||
    ua.includes("playwright")
  ) {
    return true;
  }
  return false;
}

export const botGuardService = {
  async checkAllowed(action: AuthGuardAction, email = ""): Promise<BotGuardStatus> {
    if (!supabase) {
      return { allowed: true, recentBlocks: 0, retryAfterSeconds: 0 };
    }
    try {
      const fp = getClientFingerprint();
      const emailHash = email ? await hashEmailForGuard(email) : null;
      const { data, error } = await supabase.rpc("check_auth_bot_guard", {
        _fingerprint: fp,
        _email_hash: emailHash,
        _action: action,
      });
      if (error) {
        // Gracefully pass if migration 0006 not yet applied
        return { allowed: true, recentBlocks: 0, retryAfterSeconds: 0 };
      }
      const raw = (data ?? {}) as Record<string, unknown>;
      return {
        allowed: raw.allowed !== false,
        reason: typeof raw.reason === "string" ? raw.reason : undefined,
        recentBlocks: Number(raw.recent_blocks ?? 0),
        retryAfterSeconds: Number(raw.retry_after_seconds ?? 0),
      };
    } catch {
      return { allowed: true, recentBlocks: 0, retryAfterSeconds: 0 };
    }
  },

  async reportBotBlock(
    action: AuthGuardAction,
    reason: string,
    email = "",
  ): Promise<BotGuardStatus> {
    if (!supabase) {
      return { allowed: false, reason, recentBlocks: 1, retryAfterSeconds: 60 };
    }
    try {
      const fp = getClientFingerprint();
      const emailHash = email ? await hashEmailForGuard(email) : null;
      const { data, error } = await supabase.rpc("report_auth_bot_block", {
        _fingerprint: fp,
        _email_hash: emailHash,
        _action: action,
        _reason: reason,
      });
      if (error) {
        return { allowed: false, reason, recentBlocks: 1, retryAfterSeconds: 60 };
      }
      const raw = (data ?? {}) as Record<string, unknown>;
      return {
        allowed: raw.allowed !== false,
        reason: typeof raw.reason === "string" ? raw.reason : reason,
        recentBlocks: Number(raw.recent_blocks ?? 1),
        retryAfterSeconds: Number(raw.retry_after_seconds ?? 60),
      };
    } catch {
      return { allowed: false, reason, recentBlocks: 1, retryAfterSeconds: 60 };
    }
  },
};
