import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Briefcase,
  Check,
  CheckCheck,
  Loader2,
  MessageSquare,
  Search,
  Send,
  UserCheck,
  Wifi,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import {
  useChatMessages,
  useChatRealtime,
  useChatThreads,
  useSendChatMessage,
} from "@/hooks/useChat";
import { chatService, type ChatThreadItem } from "@/services/chat.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { ProfileAvatar } from "@/components/profile/ProfileAvatar";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useQueryClient } from "@tanstack/react-query";

export default function MessagesPage() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { userId, isAdmin, isCompany } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const qc = useQueryClient();

  const paramThreadId = searchParams.get("thread");
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(paramThreadId);
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(paramThreadId));
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "recruitment" | "mentoring">("all");
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const { data: threads = [], isLoading: threadsLoading } = useChatThreads(userId ?? undefined);
  const activeThreadId = selectedThreadId || paramThreadId || threads[0]?.id || null;
  const activeThread: ChatThreadItem | null =
    threads.find((th) => th.id === activeThreadId) ?? null;

  const { data: messages = [], isLoading: msgsLoading } = useChatMessages(activeThreadId);
  const sendMutation = useSendChatMessage(userId ?? undefined);

  // Subscribe to live Supabase Realtime updates
  useChatRealtime(userId ?? undefined, activeThreadId);

  // Keep selectedThreadId synced with ?thread= query parameter
  useEffect(() => {
    if (paramThreadId) {
      setSelectedThreadId(paramThreadId);
      setMobileShowChat(true);
    }
  }, [paramThreadId]);

  // Mark incoming messages as read when opening or receiving in the active thread
  useEffect(() => {
    if (!activeThreadId || !userId) return;
    const hasUnread =
      (activeThread?.unread_count ?? 0) > 0 ||
      messages.some((m) => m.sender_id !== userId && !m.is_read);
    if (!hasUnread) return;

    void chatService.markThreadRead(activeThreadId).then(() => {
      void qc.invalidateQueries({ queryKey: ["chat-threads", userId] });
    });
  }, [activeThreadId, activeThread?.unread_count, messages, userId, qc]);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, activeThreadId]);

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((th) => {
      if (typeFilter !== "all" && th.thread_type !== typeFilter) return false;
      if (!q) return true;
      return (
        th.counterpart_name.toLowerCase().includes(q) ||
        th.counterpart_subtitle.toLowerCase().includes(q) ||
        th.subject.toLowerCase().includes(q) ||
        th.last_message_preview.toLowerCase().includes(q)
      );
    });
  }, [threads, typeFilter, searchQuery]);

  const handleSelectThread = (id: string) => {
    setSelectedThreadId(id);
    setMobileShowChat(true);
    setSearchParams({ thread: id }, { replace: true });
    setSendError(null);
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!activeThreadId) return;
    const clean = draft.trim();
    if (!clean || sendMutation.isPending) return;
    setSendError(null);
    try {
      setDraft("");
      await sendMutation.mutateAsync({ threadId: activeThreadId, body: clean });
    } catch (err) {
      setDraft(clean);
      setSendError(err instanceof Error ? err.message : t("status.errorGeneric"));
    }
  };

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString(isId ? "id-ID" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

  const formatShortDate = (iso: string) =>
    new Date(iso).toLocaleDateString(isId ? "id-ID" : "en-US", {
      day: "numeric",
      month: "short",
    });

  const headerTitle = isCompany
    ? t("chat.companyTitle")
    : isAdmin
      ? t("chat.adminTitle")
      : t("chat.userTitle");
  const headerSubtitle = isCompany
    ? t("chat.companySubtitle")
    : isAdmin
      ? t("chat.adminSubtitle")
      : t("chat.userSubtitle");

  return (
    <div>
      <PageHeader
        eyebrow={t("chat.eyebrow")}
        title={headerTitle}
        description={headerSubtitle}
        actions={
          <Badge variant="teal" className="gap-1.5">
            <Wifi className="h-3.5 w-3.5" />
            {t("chat.realtimeBadge")}
          </Badge>
        }
      />

      <div className="container py-6">
        {threadsLoading ? (
          <LoadingSpinner />
        ) : threads.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-4 py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-teal/15 text-brand-teal">
                <MessageSquare className="h-7 w-7" />
              </div>
              <div className="max-w-md space-y-1">
                <h3 className="text-base font-bold text-brand-navy">{t("chat.emptyTitle")}</h3>
                <p className="text-sm text-brand-muted">{t("chat.emptyDesc")}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {isCompany ? (
                  <Button variant="navy" size="sm" asChild>
                    <Link to="/company/applicants">{t("chat.goToApplicants")}</Link>
                  </Button>
                ) : isAdmin ? (
                  <Button variant="navy" size="sm" asChild>
                    <Link to="/admin/community-content">{t("chat.goToMentors")}</Link>
                  </Button>
                ) : (
                  <>
                    <Button variant="navy" size="sm" asChild>
                      <Link to="/dashboard/career">{t("chat.goToCareer")}</Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link to="/dashboard/community">{t("chat.goToMentors")}</Link>
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="overflow-hidden shadow-card">
            <div className="grid min-h-[560px] lg:h-[640px] lg:grid-cols-12">
              {/* LEFT PANE: THREAD LIST */}
              <div
                className={cn(
                  "flex flex-col border-r border-border bg-brand-surface/40 lg:col-span-4",
                  mobileShowChat && activeThread ? "hidden lg:flex" : "flex",
                )}
              >
                <div className="space-y-2.5 border-b border-border p-3.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t("chat.searchPlaceholder")}
                      className="pl-9"
                    />
                  </div>

                  {!isCompany && !isAdmin && (
                    <div className="flex gap-1.5">
                      {(["all", "recruitment", "mentoring"] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setTypeFilter(f)}
                          className={cn(
                            "rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors",
                            typeFilter === f
                              ? "bg-brand-navy text-white"
                              : "bg-white text-brand-muted hover:bg-muted hover:text-brand-ink dark:bg-slate-800",
                          )}
                        >
                          {t(`chat.filter.${f}`)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex-1 divide-y divide-border overflow-y-auto">
                  {filteredThreads.length === 0 ? (
                    <p className="p-6 text-center text-xs text-brand-muted">
                      {t("chat.noMatchingThreads")}
                    </p>
                  ) : (
                    filteredThreads.map((th) => {
                      const isActive = th.id === activeThreadId;
                      return (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => handleSelectThread(th.id)}
                          className={cn(
                            "flex w-full items-start gap-3 p-3.5 text-left transition-colors",
                            isActive
                              ? "bg-brand-teal/10"
                              : "hover:bg-white/70 dark:hover:bg-slate-800/60",
                          )}
                        >
                          <ProfileAvatar
                            src={th.counterpart_avatar_url}
                            name={th.counterpart_name}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-sm font-bold text-brand-ink">
                                {th.counterpart_name}
                              </p>
                              <span className="shrink-0 text-[10px] text-brand-muted">
                                {formatShortDate(th.last_message_at)}
                              </span>
                            </div>
                            <p className="truncate text-[11px] font-medium text-brand-teal">
                              {th.counterpart_subtitle || th.subject}
                            </p>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <p className="truncate text-xs text-brand-muted">
                                {th.last_message_preview || t("chat.noMessagesYet")}
                              </p>
                              {th.unread_count > 0 && (
                                <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-brand-teal px-1.5 text-[10px] font-bold text-white">
                                  {th.unread_count}
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* RIGHT PANE: ACTIVE CONVERSATION */}
              <div
                className={cn(
                  "flex flex-col bg-white dark:bg-slate-900/50 lg:col-span-8",
                  !mobileShowChat && activeThread ? "hidden lg:flex" : "flex",
                )}
              >
                {!activeThread ? (
                  <div className="flex flex-1 items-center justify-center p-8 text-sm text-brand-muted">
                    {t("chat.selectThreadHint")}
                  </div>
                ) : (
                  <>
                    {/* Thread Header */}
                    <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="px-2 lg:hidden"
                          onClick={() => setMobileShowChat(false)}
                          aria-label="Back to conversations"
                        >
                          <ArrowLeft className="h-4 w-4" />
                        </Button>
                        <ProfileAvatar
                          src={activeThread.counterpart_avatar_url}
                          name={activeThread.counterpart_name}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-brand-navy">
                            {activeThread.counterpart_name}
                          </p>
                          <p className="truncate text-xs text-brand-muted">
                            {activeThread.subject}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge
                          variant={activeThread.thread_type === "recruitment" ? "navy" : "teal"}
                        >
                          {activeThread.thread_type === "recruitment" ? (
                            <Briefcase className="h-3 w-3" />
                          ) : (
                            <UserCheck className="h-3 w-3" />
                          )}
                          {t(`chat.filter.${activeThread.thread_type}`)}
                        </Badge>
                      </div>
                    </div>

                    {/* Message Stream */}
                    <div className="flex-1 space-y-3 overflow-y-auto bg-brand-surface/30 p-4">
                      {msgsLoading ? (
                        <LoadingSpinner />
                      ) : messages.length === 0 ? (
                        <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                          <MessageSquare className="h-8 w-8 text-brand-muted/50" />
                          <p className="mt-2 text-sm font-medium text-brand-ink">
                            {t("chat.startConversationTitle")}
                          </p>
                          <p className="mt-0.5 text-xs text-brand-muted">
                            {t("chat.startConversationDesc")}
                          </p>
                        </div>
                      ) : (
                        messages.map((msg) => {
                          const mine = msg.sender_id === userId;
                          return (
                            <div
                              key={msg.id}
                              className={cn("flex", mine ? "justify-end" : "justify-start")}
                            >
                              <div
                                className={cn(
                                  "max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[72%]",
                                  mine
                                    ? "rounded-br-sm bg-brand-navy text-white"
                                    : "rounded-bl-sm border border-border bg-white text-brand-ink dark:bg-slate-800",
                                )}
                              >
                                <p className="whitespace-pre-wrap break-words leading-relaxed">
                                  {msg.body}
                                </p>
                                <div
                                  className={cn(
                                    "mt-1 flex items-center justify-end gap-1 text-[10px]",
                                    mine ? "text-white/75" : "text-brand-muted",
                                  )}
                                >
                                  <span>{formatTime(msg.created_at)}</span>
                                  {mine &&
                                    (msg.is_read ? (
                                      <CheckCheck className="h-3.5 w-3.5 text-teal-300" />
                                    ) : (
                                      <Check className="h-3.5 w-3.5" />
                                    ))}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={messagesEndRef} />
                    </div>

                    {/* Composer */}
                    <form
                      onSubmit={(e) => void handleSend(e)}
                      className="space-y-2 border-t border-border bg-white p-3.5 dark:bg-slate-900"
                    >
                      {sendError && (
                        <p className="text-xs font-medium text-red-600">{sendError}</p>
                      )}
                      <div className="flex items-center gap-2">
                        <Input
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          placeholder={t("chat.messagePlaceholder")}
                          maxLength={2000}
                          disabled={sendMutation.isPending}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              void handleSend();
                            }
                          }}
                        />
                        <Button
                          type="submit"
                          variant="navy"
                          disabled={sendMutation.isPending || !draft.trim()}
                        >
                          {sendMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                          <span className="hidden sm:inline">{t("chat.sendButton")}</span>
                        </Button>
                      </div>
                    </form>
                  </>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
