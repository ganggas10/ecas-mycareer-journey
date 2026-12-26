import { Globe } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={cn(
        "inline-flex items-center gap-1 rounded-lg border border-border bg-white p-0.5 text-xs font-semibold",
        className
      )}
    >
      <Globe className="ml-1.5 h-3.5 w-3.5 text-brand-muted" />
      <button
        type="button"
        onClick={() => setLanguage("id")}
        className={cn(
          "rounded-md px-2 py-1 transition-colors",
          language === "id"
            ? "bg-brand-navy text-white"
            : "text-brand-muted hover:text-brand-ink"
        )}
      >
        ID
      </button>
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={cn(
          "rounded-md px-2 py-1 transition-colors",
          language === "en"
            ? "bg-brand-navy text-white"
            : "text-brand-muted hover:text-brand-ink"
        )}
      >
        EN
      </button>
    </div>
  );
}
