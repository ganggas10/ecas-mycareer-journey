import React, { createContext, useCallback, useEffect, useState } from "react";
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

      const [profile, roles] = await Promise.all([
        profileService.getProfile(session.user.id).catch(() => null),
        authService.fetchUserRoles(session.user.id).catch(() => [] as AppRole[]),
      ]);

      setState({
        userId: session.user.id,
        email: session.user.email ?? null,
        profile,
        roles,
        isAdmin: roles.includes("admin"),
        isLoading: false,
        isSupabaseReady: true,
      });
    } catch {
      setState({ ...initialState, isLoading: false, isSupabaseReady: true });
    }
  }, []);

  useEffect(() => {
    void loadUserContext();
    if (!supabase) return;

    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      void loadUserContext();
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadUserContext]);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setState({ ...initialState, isLoading: false, isSupabaseReady: isSupabaseConfigured });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, refreshAuth: loadUserContext, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
