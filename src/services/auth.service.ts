import { getSupabaseClient, supabase } from "@/integrations/supabase/client";
import type { AppRole } from "@/types/auth";

export function mapAuthErrorKey(err: unknown): string {
  const raw = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (raw.includes("supabase belum terhubung")) return "auth.errors.supabaseMissing";
  if (raw.includes("invalid login credentials")) return "auth.errors.invalidCredentials";
  if (raw.includes("email not confirmed")) return "auth.errors.emailNotConfirmed";
  if (raw.includes("already registered") || raw.includes("already exists")) {
    return "auth.errors.alreadyRegistered";
  }
  if (raw.includes("rate limit") || raw.includes("too many")) return "auth.errors.rateLimit";
  if (raw.includes("password")) return "auth.errors.weakPassword";
  return "auth.errors.generic";
}

export const authService = {
  async getSession() {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  async signUp(email: string, password: string, fullName: string, preferredLanguage: "id" | "en") {
    const client = getSupabaseClient();
    const redirectTo = `${import.meta.env.VITE_APP_URL || window.location.origin}/auth/callback`;
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectTo,
        data: {
          full_name: fullName,
          preferred_language: preferredLanguage,
        },
      },
    });
    if (error) throw error;
    return data;
  },

  async resendVerificationEmail(email: string) {
    const client = getSupabaseClient();
    const redirectTo = `${import.meta.env.VITE_APP_URL || window.location.origin}/auth/callback`;
    const { error } = await client.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) throw error;
  },

  async signIn(email: string, password: string) {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signOut() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async resetPasswordForEmail(email: string) {
    const client = getSupabaseClient();
    const redirectTo = `${import.meta.env.VITE_APP_URL || window.location.origin}/reset-password`;
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  },

  async updatePassword(newPassword: string) {
    const client = getSupabaseClient();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw error;
  },

  async exchangeCodeForSession(code: string) {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return data;
  },

  async fetchUserRoles(userId: string): Promise<AppRole[]> {
    if (!supabase) return [];
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId);
    if (error) throw error;
    return (data ?? []).map((row) => row.role);
  },
};
