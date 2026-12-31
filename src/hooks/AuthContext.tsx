import React, { createContext, useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { authService } from "@/services/auth.service";
import { profileService } from "@/services/profile.service";
import { settingsService } from "@/services/settings.service";
import { useTheme } from "@/hooks/ThemeContext";
import type { AppRole, AuthState } from "@/types/auth";

export interface AuthContextValue extends AuthState {
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

function resolvePrimaryRole(roles: AppRole[]): AppRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("company")) return "company";
  if (roles.includes("instructor")) return "instructor";
  if (roles.includes("mentor")) return "mentor";
  return "user";
}

const initialState: AuthState = {
  userId: null,
  email: null,
  profile: null,
  primaryRole: "user",
  roles: [],
  isAdmin: false,
  isCompany: false,
  isLoading: isSupabaseConfigured,
  isSupabaseReady: isSupabaseConfigured,
};

export const AuthContext = createContext<AuthContextValue>({
  ...initialState,
  refreshAuth: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(initialState);
  const queryClient = useQueryClient();
  const { applyAppearance } = useTheme();

  const loadUserContext = useCallback(async () => {
    if (!supabase) {
      setState({ ...initialState, isLoading: false, isSupabaseReady: false });
      return;
    }

    try {
      const session = await authService.getSession();
      if (!session?.user) {
        setState({ ...initialState, isLoading: false, isSupabaseReady: true });
        return;
      }

      // Verify token against Supabase Auth server to catch expired/revoked sessions cleanly
      const { data: userCheck, error: userErr } = await supabase.auth.getUser();
      if (userErr || !userCheck?.user) {
        await supabase.auth.signOut().catch(() => {});
        queryClient.clear();
        setState({ ...initialState, isLoading: false, isSupabaseReady: true });
        return;
      }

      const activeUser = userCheck.user;
      const [profile, roles, savedSettings] = await Promise.all([
        profileService.getProfile(activeUser.id).catch(() => null),
        authService.fetchUserRoles(activeUser.id).catch(() => [] as AppRole[]),
        settingsService.getOrCreateSettings(activeUser.id).catch(() => null),
      ]);

      // Sync persisted appearance & accessibility settings upon login/restore
      if (savedSettings) {
        applyAppearance({
          themeMode: savedSettings.theme_mode,
          fontSize: savedSettings.font_size,
          accentColor: savedSettings.accent_color,
          highContrast: savedSettings.high_contrast,
          reduceMotion: savedSettings.reduce_motion,
          keyboardFocusEnhanced: savedSettings.keyboard_focus_enhanced,
          screenReaderHints: savedSettings.screen_reader_hints,
        });
      }

      // Record real device login activity non-blockingly
      void settingsService.recordCurrentLoginActivity();

      const primaryRole = resolvePrimaryRole(roles);

      setState({
        userId: activeUser.id,
        email: activeUser.email ?? null,
        profile,
        primaryRole,
        roles: [primaryRole],
        isAdmin: primaryRole === "admin",
        isCompany: primaryRole === "company",
        isLoading: false,
        isSupabaseReady: true,
      });
    } catch {
      setState({ ...initialState, isLoading: false, isSupabaseReady: true });
    }
  }, [applyAppearance, queryClient]);

  useEffect(() => {
    void loadUserContext();
    if (!supabase) return;

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        setState({ ...initialState, isLoading: false, isSupabaseReady: true });
        return;
      }
      void loadUserContext();
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadUserContext, queryClient]);

  const signOut = useCallback(async () => {
    await authService.signOut();
    queryClient.clear();
    setState({ ...initialState, isLoading: false, isSupabaseReady: isSupabaseConfigured });
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{ ...state, refreshAuth: loadUserContext, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
