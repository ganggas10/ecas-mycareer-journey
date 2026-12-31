import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/ThemeContext";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-border bg-card p-1 shadow-soft"
      role="group"
      aria-label={t("theme.toggleAria")}
    >
      <button
        type="button"
        data-compact-touch
        onClick={() => setTheme("light")}
        aria-label={t("theme.light")}
        aria-pressed={theme === "light"}
        title={t("theme.light")}
        className={cn(
          "inline-flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full transition-all",
          theme === "light"
            ? "bg-brand-navy text-white shadow-sm"
            : "text-brand-muted hover:text-brand-ink",
        )}
      >
        <Sun className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        data-compact-touch
        onClick={() => setTheme("dark")}
        aria-label={t("theme.dark")}
        aria-pressed={theme === "dark"}
        title={t("theme.dark")}
        className={cn(
          "inline-flex h-8 w-8 sm:h-7 sm:w-7 items-center justify-center rounded-full transition-all",
          theme === "dark"
            ? "bg-brand-teal text-white shadow-sm"
            : "text-brand-muted hover:text-brand-ink",
        )}
      >
        <Moon className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
