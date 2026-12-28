import { Moon, Sun } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/ThemeContext";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();

  return (
    <div
      className="inline-flex items-center gap-0.5 rounded-full border border-border bg-card p-1 shadow-soft"
      role="group"
      aria-label={t("theme.toggleAria")}
    >
      <button
        type="button"
        onClick={() => setTheme("light")}
        aria-pressed={theme === "light"}
        title={t("theme.light")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all",
          theme === "light"
            ? "bg-brand-navy text-white shadow-sm"
            : "text-brand-muted hover:text-brand-ink",
        )}
      >
        <Sun className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{t("theme.light")}</span>
      </button>
      <button
        type="button"
        onClick={() => setTheme("dark")}
        aria-pressed={theme === "dark"}
        title={t("theme.dark")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-all",
          theme === "dark"
            ? "bg-brand-teal text-white shadow-sm"
            : "text-brand-muted hover:text-brand-ink",
        )}
      >
        <Moon className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">{t("theme.dark")}</span>
      </button>
    </div>
  );
}
