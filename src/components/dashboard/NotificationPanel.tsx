import { Bell, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { useAuth } from "@/hooks/useAuth";
import { useLanguage } from "@/hooks/useLanguage";
import type { NotificationRecord } from "@/services/notification.service";

interface NotificationPanelProps {
  notifications: NotificationRecord[];
  onMarkAllRead?: () => void;
}

export function NotificationPanel({ notifications, onMarkAllRead }: NotificationPanelProps) {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { profile, email } = useAuth();
  const hasUnread = notifications.some((n) => !n.is_read);
  const memberName = profile?.full_name || email?.split("@")[0] || "Member";

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bell className="h-4 w-4 text-brand-teal" />
          {t("dashboard.notificationsTitle")}
        </CardTitle>
        {hasUnread && onMarkAllRead && (
          <button
            type="button"
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            <Check className="h-3.5 w-3.5" />
            {t("dashboard.markAllRead")}
          </button>
        )}
      </CardHeader>
      <CardContent>
        {notifications.length === 0 ? (
          <p className="text-sm text-brand-muted">{t("dashboard.noNotifications")}</p>
        ) : (
          <div className="space-y-2.5">
            {notifications.slice(0, 5).map((n) => (
              <div
                key={n.id}
                className={`rounded-lg border p-3 text-xs ${
                  n.is_read ? "border-border bg-white" : "border-brand-teal/40 bg-brand-teal/5"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ProfileAvatar src={profile?.avatar_url} name={memberName} size="xs" />
                    <Badge variant={n.is_read ? "outline" : "teal"}>{n.notification_type}</Badge>
                  </div>
                  <span className="text-[11px] text-brand-muted">
                    {new Date(n.created_at).toLocaleDateString(language === "id" ? "id-ID" : "en-US")}
                  </span>
                </div>
                <p className="mt-1.5 font-bold text-brand-ink">
                  {language === "id" ? n.title_id : n.title_en}
                </p>
                <p className="mt-0.5 text-brand-muted">
                  {language === "id" ? n.message_id : n.message_en}
                </p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
