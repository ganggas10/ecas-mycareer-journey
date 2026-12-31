import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Accessibility,
  Bell,
  BookOpen,
  CreditCard,
  Eye,
  HelpCircle,
  Palette,
  ShieldCheck,
  User,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ErrorState } from "@/components/common/ErrorState";
import { ProfileSettingsSection } from "@/components/settings/ProfileSettingsSection";
import { AppearanceSettingsSection } from "@/components/settings/AppearanceSettingsSection";
import { LearningSettingsSection } from "@/components/settings/LearningSettingsSection";
import { NotificationsSettingsSection } from "@/components/settings/NotificationsSettingsSection";
import { SecuritySettingsSection } from "@/components/settings/SecuritySettingsSection";
import { PrivacySettingsSection } from "@/components/settings/PrivacySettingsSection";
import { PaymentSettingsSection } from "@/components/settings/PaymentSettingsSection";
import { AccessibilitySettingsSection } from "@/components/settings/AccessibilitySettingsSection";
import { HelpSupportSection } from "@/components/settings/HelpSupportSection";
import { useAuth } from "@/hooks/useAuth";
import { useUserSettings } from "@/hooks/useSettings";
import { cn } from "@/lib/utils";

type SettingsTabKey =
  | "profile"
  | "preferences"
  | "learning"
  | "notifications"
  | "security"
  | "privacy"
  | "payments"
  | "accessibility"
  | "help";

const SETTINGS_TABS: Array<{ key: SettingsTabKey; icon: typeof User }> = [
  { key: "profile", icon: User },
  { key: "preferences", icon: Palette },
  { key: "learning", icon: BookOpen },
  { key: "notifications", icon: Bell },
  { key: "security", icon: ShieldCheck },
  { key: "privacy", icon: Eye },
  { key: "payments", icon: CreditCard },
  { key: "accessibility", icon: Accessibility },
  { key: "help", icon: HelpCircle },
];

export default function SettingsPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: settings, isLoading, error, refetch } = useUserSettings(userId ?? undefined);

  const activeTab: SettingsTabKey = useMemo(() => {
    const raw = searchParams.get("tab") as SettingsTabKey | null;
    if (raw && SETTINGS_TABS.some((tab) => tab.key === raw)) {
      return raw;
    }
    return "profile";
  }, [searchParams]);

  const setActiveTab = (tab: SettingsTabKey) => {
    setSearchParams({ tab }, { replace: true });
  };

  const needsSettingsRow =
    activeTab === "learning" ||
    activeTab === "notifications" ||
    activeTab === "security" ||
    activeTab === "privacy" ||
    activeTab === "accessibility";

  return (
    <div>
      <PageHeader
        eyebrow={t("settingsPage.eyebrow")}
        title={t("settingsPage.title")}
        description={t("settingsPage.subtitle")}
      />

      <div className="container py-6 sm:py-8">
        <div className="grid min-w-0 gap-6 lg:grid-cols-12">
          {/* Category Navigation: Horizontal scrollable pills on mobile (strictly contained via min-w-0), Sticky vertical sidebar on desktop */}
          <aside className="min-w-0 lg:col-span-3" aria-label="Settings categories">
            <nav className="flex w-full max-w-full gap-1.5 overflow-x-auto pb-2 lg:sticky lg:top-20 lg:flex-col lg:overflow-visible lg:rounded-xl lg:border lg:border-border lg:bg-card lg:p-2 lg:shadow-soft">
              {SETTINGS_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex shrink-0 items-center gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition sm:text-sm",
                      active
                        ? "bg-brand-navy text-white shadow-soft"
                        : "border border-border bg-card text-brand-muted hover:bg-muted hover:text-brand-ink lg:border-0 lg:bg-transparent",
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="whitespace-nowrap">
                      {t(`settingsCenter.categories.${tab.key}`)}
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Active Category Content */}
          <div className="min-w-0 lg:col-span-9">
            {needsSettingsRow && isLoading ? (
              <LoadingSpinner />
            ) : needsSettingsRow && (error || !settings) ? (
              <ErrorState
                message={(() => {
                  const errObj = error as { message?: string; code?: string } | null;
                  if (errObj?.code === "PGRST205" || errObj?.message?.includes("user_settings")) {
                    return t("settingsCenter.migrationRequired");
                  }
                  return errObj?.message || t("status.errorGeneric");
                })()}
                onRetry={() => void refetch()}
              />
            ) : (
              <>
                {activeTab === "profile" && <ProfileSettingsSection />}
                {activeTab === "preferences" && <AppearanceSettingsSection />}
                {activeTab === "learning" && settings && (
                  <LearningSettingsSection settings={settings} />
                )}
                {activeTab === "notifications" && settings && (
                  <NotificationsSettingsSection settings={settings} />
                )}
                {activeTab === "security" && settings && (
                  <SecuritySettingsSection settings={settings} />
                )}
                {activeTab === "privacy" && settings && (
                  <PrivacySettingsSection settings={settings} />
                )}
                {activeTab === "payments" && <PaymentSettingsSection />}
                {activeTab === "accessibility" && settings && (
                  <AccessibilitySettingsSection settings={settings} />
                )}
                {activeTab === "help" && <HelpSupportSection />}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
