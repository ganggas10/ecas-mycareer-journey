import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  CheckCircle2,
  Inbox,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { securitySupportService } from "@/services/security-support.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { StatCard } from "@/components/dashboard/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminSecuritySupportPage() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const qc = useQueryClient();

  const [tab, setTab] = useState<"security" | "contact">("security");
  const [statusFilter, setStatusFilter] = useState<"all" | "new" | "in_progress" | "resolved">(
    "all",
  );
  const [noteDraft, setNoteDraft] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);

  const { data: security, isLoading: secLoading } = useQuery({
    queryKey: ["admin-security-monitor"],
    queryFn: () => securitySupportService.adminGetSecurityMonitor(),
  });

  const { data: messages = [], isLoading: msgLoading } = useQuery({
    queryKey: ["admin-contact-messages"],
    queryFn: () => securitySupportService.adminListContactMessages(),
  });

  const unblockMut = useMutation({
    mutationFn: (fp: string) => securitySupportService.adminUnblockFingerprint(fp),
    onSuccess: () => {
      setBanner(t("securityAdmin.unblockedSuccess"));
      void qc.invalidateQueries({ queryKey: ["admin-security-monitor"] });
    },
  });

  const updateMsgMut = useMutation({
    mutationFn: (vars: {
      id: string;
      status: "new" | "in_progress" | "resolved";
      admin_notes: string;
    }) => securitySupportService.adminUpdateContactMessage(vars.id, userId!, vars),
    onSuccess: () => {
      setBanner(t("securityAdmin.contactUpdated"));
      void qc.invalidateQueries({ queryKey: ["admin-contact-messages"] });
    },
  });

  const filteredMessages = messages.filter(
    (m) => statusFilter === "all" || m.status === statusFilter,
  );
  const newContactCount = messages.filter((m) => m.status === "new").length;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("nav.admin")}
        title={t("securityAdmin.title")}
        description={t("securityAdmin.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={tab === "security" ? "navy" : "outline"}
              onClick={() => setTab("security")}
            >
              <ShieldAlert className="h-4 w-4" />
              {t("securityAdmin.tabSecurity")} ({security?.active_lockouts.length ?? 0})
            </Button>
            <Button
              size="sm"
              variant={tab === "contact" ? "navy" : "outline"}
              onClick={() => setTab("contact")}
            >
              <Inbox className="h-4 w-4" />
              {t("securityAdmin.tabContact")} ({newContactCount})
            </Button>
          </div>
        }
      />

      {banner && (
        <div className="flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{banner}</span>
        </div>
      )}

      {/* TAB 1: ANTI-BOT SECURITY MONITOR */}
      {tab === "security" &&
        (secLoading || !security ? (
          <LoadingSpinner />
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                label={t("securityAdmin.blocked24h")}
                value={security.blocked_24h}
                icon={<ShieldAlert className="h-5 w-5 text-red-500" />}
              />
              <StatCard
                label={t("securityAdmin.blocked7d")}
                value={security.blocked_7d}
                icon={<ShieldCheck className="h-5 w-5 text-brand-teal" />}
              />
              <StatCard
                label={t("securityAdmin.activeLockouts")}
                value={security.active_lockouts.length}
                icon={<Unlock className="h-5 w-5 text-amber-600" />}
              />
            </div>

            {/* Active 15-min Lockouts */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("securityAdmin.activeLockoutsTitle")}</CardTitle>
              </CardHeader>
              <CardContent>
                {security.active_lockouts.length === 0 ? (
                  <p className="text-sm text-brand-muted">{t("securityAdmin.noActiveLockouts")}</p>
                ) : (
                  <div className="space-y-2.5">
                    {security.active_lockouts.map((lock) => (
                      <div
                        key={lock.fingerprint}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-xs"
                      >
                        <div>
                          <p className="font-mono font-bold text-red-900">{lock.fingerprint}</p>
                          <p className="text-red-700">
                            {lock.attempts_15m}x · {new Date(lock.last_seen_at).toLocaleString()}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={unblockMut.isPending}
                          onClick={() => void unblockMut.mutateAsync(lock.fingerprint)}
                        >
                          {unblockMut.isPending ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5" />
                          )}
                          {t("securityAdmin.unblockButton")}
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Bot Block Events */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("securityAdmin.recentLogsTitle")}</CardTitle>
              </CardHeader>
              <CardContent>
                {security.recent_events.length === 0 ? (
                  <p className="text-sm text-brand-muted">{t("securityAdmin.noLogsYet")}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border text-brand-muted">
                        <tr>
                          <th className="py-2 pr-3">{t("securityAdmin.colTime")}</th>
                          <th className="py-2 pr-3">{t("securityAdmin.colAction")}</th>
                          <th className="py-2 pr-3">{t("securityAdmin.colReason")}</th>
                          <th className="py-2">{t("securityAdmin.colFingerprint")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {security.recent_events.map((ev) => (
                          <tr key={ev.id}>
                            <td className="py-2.5 pr-3 whitespace-nowrap text-brand-muted">
                              {new Date(ev.created_at).toLocaleString()}
                            </td>
                            <td className="py-2.5 pr-3">
                              <Badge variant="navy">{ev.action}</Badge>
                            </td>
                            <td className="py-2.5 pr-3 font-medium text-brand-ink">{ev.reason}</td>
                            <td className="py-2.5 font-mono text-[11px] text-brand-muted">
                              {ev.fingerprint}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        ))}

      {/* TAB 2: CONTACT SUPPORT INBOX */}
      {tab === "contact" &&
        (msgLoading ? (
          <LoadingSpinner />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(["all", "new", "in_progress", "resolved"] as const).map((st) => (
                <Button
                  key={st}
                  size="sm"
                  variant={statusFilter === st ? "navy" : "outline"}
                  onClick={() => setStatusFilter(st)}
                >
                  {t(`securityAdmin.contactStatus.${st}`)}
                </Button>
              ))}
            </div>

            {filteredMessages.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-brand-muted">
                  {t("securityAdmin.noContactMessages")}
                </CardContent>
              </Card>
            ) : (
              filteredMessages.map((msg) => (
                <Card key={msg.id}>
                  <CardContent className="space-y-3 p-5 text-xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-brand-navy">{msg.subject}</p>
                        <p className="text-brand-muted">
                          {msg.name} ({msg.email}) · {new Date(msg.created_at).toLocaleString()}
                        </p>
                      </div>
                      <Badge
                        variant={
                          msg.status === "resolved"
                            ? "teal"
                            : msg.status === "in_progress"
                              ? "warning"
                              : "destructive"
                        }
                      >
                        {t(`securityAdmin.contactStatus.${msg.status}`)}
                      </Badge>
                    </div>

                    <p className="whitespace-pre-line rounded-lg bg-brand-surface p-3 text-sm text-brand-ink">
                      {msg.message}
                    </p>

                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Input
                        value={noteDraft[msg.id] ?? msg.admin_notes ?? ""}
                        onChange={(e) =>
                          setNoteDraft((p) => ({ ...p, [msg.id]: e.target.value }))
                        }
                        placeholder={t("securityAdmin.adminNotePlaceholder")}
                        className="flex-1"
                      />
                      <div className="flex shrink-0 gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={updateMsgMut.isPending}
                          onClick={() =>
                            void updateMsgMut.mutateAsync({
                              id: msg.id,
                              status: "in_progress",
                              admin_notes: noteDraft[msg.id] ?? msg.admin_notes ?? "",
                            })
                          }
                        >
                          {t("securityAdmin.markInProgress")}
                        </Button>
                        <Button
                          size="sm"
                          variant="teal"
                          disabled={updateMsgMut.isPending}
                          onClick={() =>
                            void updateMsgMut.mutateAsync({
                              id: msg.id,
                              status: "resolved",
                              admin_notes: noteDraft[msg.id] ?? msg.admin_notes ?? "",
                            })
                          }
                        >
                          {t("securityAdmin.markResolved")}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        ))}
    </div>
  );
}
