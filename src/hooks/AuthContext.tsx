import React, { createContext, useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";
import { authService } from "@/services/auth.service";
import { profileService } from "@/services/profile.service";
import type { AppRole, AuthState } from "@/types/auth";

export interface AuthContextValue extends AuthState {
  refreshAuth: () => Promise<void>;
  signOut: () => Promise<void>;
}

const initialState: AuthState = {
  userId: null,
  email: null,
  profile: null,
  roles: [],
  isAdmin: false,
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
      const [profile, roles] = await Promise.all([
        profileService.getProfile(activeUser.id).catch(() => null),
        authService.fetchUserRoles(activeUser.id).catch(() => [] as AppRole[]),
      ]);

      setState({
        userId: activeUser.id,
        email: activeUser.email ?? null,
        profile,
        roles,
        isAdmin: roles.includes("admin"),
        isLoading: false,
        isSupabaseReady: true,
      });
    } catch {
      setState({ ...initialState, isLoading: false, isSupabaseReady: true });
    }
  }, [queryClient]);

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
