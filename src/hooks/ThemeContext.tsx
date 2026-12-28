import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type ThemeMode = "light" | "dark";
export type ThemePreference = "light" | "dark" | "system";
export type FontSizePreference = "small" | "normal" | "large";
export type AccentColorPreference = "blue" | "teal" | "purple" | "navy";

export interface AppearancePreferences {
  themeMode: ThemePreference;
  fontSize: FontSizePreference;
  accentColor: AccentColorPreference;
  highContrast: boolean;
  reduceMotion: boolean;
  keyboardFocusEnhanced: boolean;
  screenReaderHints: boolean;
}

interface ThemeContextValue {
  /** Resolved effective theme ("light" | "dark") used by charts & icon toggle */
  theme: ThemeMode;
  /** Stored user preference ("light" | "dark" | "system") */
  themePreference: ThemePreference;
  fontSize: FontSizePreference;
  accentColor: AccentColorPreference;
  highContrast: boolean;
  reduceMotion: boolean;
  keyboardFocusEnhanced: boolean;
  screenReaderHints: boolean;
  setTheme: (mode: ThemePreference) => void;
  toggleTheme: () => void;
  applyAppearance: (patch: Partial<AppearancePreferences>) => void;
}

const THEME_STORAGE_KEY = "mcj_theme";
const APPEARANCE_STORAGE_KEY = "mcj_appearance";

const DEFAULT_APPEARANCE: AppearancePreferences = {
  themeMode: "light",
  fontSize: "normal",
  accentColor: "teal",
  highContrast: false,
  reduceMotion: false,
  keyboardFocusEnhanced: false,
  screenReaderHints: false,
};

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

function getSystemTheme(): ThemeMode {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getInitialAppearance(): AppearancePreferences {
  if (typeof window === "undefined") return DEFAULT_APPEARANCE;
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppearancePreferences>;
      return { ...DEFAULT_APPEARANCE, ...parsed };
    }
    const legacy = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (legacy === "dark" || legacy === "light" || legacy === "system") {
      return { ...DEFAULT_APPEARANCE, themeMode: legacy };
    }
  } catch {
    // Ignore storage restrictions
  }
  return DEFAULT_APPEARANCE;
}

function applyAppearanceToDom(prefs: AppearancePreferences, resolved: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.style.colorScheme = resolved;
  root.dataset.fontSize = prefs.fontSize;
  root.dataset.accent = prefs.accentColor;
  root.classList.toggle("high-contrast", prefs.highContrast);
  root.classList.toggle("reduce-motion", prefs.reduceMotion);
  root.classList.toggle("enhanced-focus", prefs.keyboardFocusEnhanced);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AppearancePreferences>(getInitialAppearance);
  const [systemTheme, setSystemTheme] = useState<ThemeMode>(getSystemTheme);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? "dark" : "light");
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const resolvedTheme: ThemeMode = prefs.themeMode === "system" ? systemTheme : prefs.themeMode;

  useEffect(() => {
    applyAppearanceToDom(prefs, resolvedTheme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, resolvedTheme);
      window.localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage restrictions
    }
  }, [prefs, resolvedTheme]);

  const setTheme = useCallback((mode: ThemePreference) => {
    setPrefs((prev) => ({ ...prev, themeMode: mode }));
  }, []);

  const toggleTheme = useCallback(() => {
    setPrefs((prev) => {
      const currentResolved: ThemeMode = prev.themeMode === "system" ? getSystemTheme() : prev.themeMode;
      const next: ThemeMode = currentResolved === "dark" ? "light" : "dark";
      return { ...prev, themeMode: next };
    });
  }, []);

  const applyAppearance = useCallback((patch: Partial<AppearancePreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme: resolvedTheme,
        themePreference: prefs.themeMode,
        fontSize: prefs.fontSize,
        accentColor: prefs.accentColor,
        highContrast: prefs.highContrast,
        reduceMotion: prefs.reduceMotion,
        keyboardFocusEnhanced: prefs.keyboardFocusEnhanced,
        screenReaderHints: prefs.screenReaderHints,
        setTheme,
        toggleTheme,
        applyAppearance,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
