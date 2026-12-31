import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useMyCompany } from "@/hooks/useCompany";
import {
  calendarService,
  type CalendarEventType,
  type UnifiedCalendarEvent,
} from "@/services/calendar.service";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const TYPE_BADGE: Record<CalendarEventType, BadgeProps["variant"]> = {
  interview: "purple",
  mentoring: "teal",
  project_deadline: "warning",
  learning: "navy",
  custom: "outline",
};

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function CareerCalendarPage() {
  const { t, i18n } = useTranslation();
  const isId = i18n.language === "id";
  const { userId, isCompany } = useAuth();
  const { data: company } = useMyCompany(isCompany ? (userId ?? undefined) : undefined);
  const qc = useQueryClient();

  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<"all" | CalendarEventType>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    event_type: "mentoring" as CalendarEventType,
    start_at: "",
    location_or_link: "",
  });

  const { data: events = [], isLoading } = useQuery({
    queryKey: ["career-calendar", userId, isCompany, company?.id],
    queryFn: () =>
      calendarService.listUnifiedEvents(
        userId!,
        isCompany ? "company" : "user",
        company?.id ?? null,
      ),
    enabled: Boolean(userId && (!isCompany || company !== undefined)),
  });

  const createMut = useMutation({
    mutationFn: () => calendarService.createEvent(userId!, form),
    onSuccess: () => {
      setCreateOpen(false);
      setForm({ title: "", description: "", event_type: "mentoring", start_at: "", location_or_link: "" });
      void qc.invalidateQueries({ queryKey: ["career-calendar", userId] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => calendarService.deleteEvent(id),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["career-calendar", userId] }),
  });

  const eventsByDay = useMemo(() => {
    const map = new Map<string, UnifiedCalendarEvent[]>();
    for (const ev of events) {
      const key = toDateKey(new Date(ev.start_at));
      const list = map.get(key) ?? [];
      list.push(ev);
      map.set(key, list);
    }
    return map;
  }, [events]);

  const visibleEvents = useMemo(() => {
    return events.filter((ev) => {
      if (typeFilter !== "all" && ev.event_type !== typeFilter) return false;
      if (selectedDayKey && toDateKey(new Date(ev.start_at)) !== selectedDayKey) return false;
      return true;
    });
  }, [events, typeFilter, selectedDayKey]);

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayKey = toDateKey(new Date());

  const monthLabel = viewMonth.toLocaleDateString(isId ? "id-ID" : "en-US", {
    month: "long",
    year: "numeric",
  });
  const dayNames = isId
    ? ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]
    : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div>
      <PageHeader
        eyebrow={t("calendar.eyebrow")}
        title={t("calendar.title")}
        description={t("calendar.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            {events.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => calendarService.downloadIcsFile(events)}
              >
                <Download className="h-4 w-4" />
                {t("calendar.exportAllIcs")}
              </Button>
            )}
            <Button type="button" size="sm" variant="navy" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              {t("calendar.addEventButton")}
            </Button>
          </div>
        }
      />

      <div className="container py-8">
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* LEFT: MONTHLY CALENDAR GRID */}
            <Card className="lg:col-span-5">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
                <CardTitle className="text-base capitalize">{monthLabel}</CardTitle>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const now = new Date();
                      setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                      setSelectedDayKey(null);
                    }}
                  >
                    {t("calendar.todayButton")}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent>
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-brand-muted">
                  {dayNames.map((dn) => (
                    <div key={dn} className="py-1">
                      {dn}
                    </div>
                  ))}
                </div>

                <div className="mt-1 grid grid-cols-7 gap-1">
                  {Array.from({ length: firstWeekday }).map((_, i) => (
                    <div key={`empty-${i}`} className="h-11" />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const key = toDateKey(new Date(year, month, dayNum));
                    const dayEvents = eventsByDay.get(key) ?? [];
                    const isSelected = selectedDayKey === key;
                    const isToday = todayKey === key;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSelectedDayKey(isSelected ? null : key)}
                        className={cn(
                          "flex h-11 flex-col items-center justify-center rounded-lg border text-xs font-semibold transition",
                          isSelected
                            ? "border-brand-navy bg-brand-navy text-white"
                            : isToday
                              ? "border-brand-teal bg-brand-teal/10 text-brand-navy"
                              : "border-transparent hover:border-border hover:bg-brand-surface",
                        )}
                      >
                        <span>{dayNum}</span>
                        {dayEvents.length > 0 && (
                          <span className="mt-0.5 flex gap-0.5">
                            {dayEvents.slice(0, 3).map((ev) => (
                              <span
                                key={ev.id}
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  isSelected ? "bg-teal-300" : "bg-brand-teal",
                                )}
                              />
                            ))}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* RIGHT: AGENDA LIST + GOOGLE / ICS EXPORT */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "interview", "mentoring", "project_deadline", "learning", "custom"] as const).map(
                    (ft) => (
                      <button
                        key={ft}
                        type="button"
                        onClick={() => setTypeFilter(ft)}
                        className={cn(
                          "rounded-lg border px-2.5 py-1 text-xs font-semibold transition",
                          typeFilter === ft
                            ? "border-brand-navy bg-brand-navy text-white"
                            : "border-border bg-white text-brand-muted hover:text-brand-ink dark:bg-slate-900",
                        )}
                      >
                        {t(`calendar.types.${ft}`)}
                      </button>
                    ),
                  )}
                </div>

                {selectedDayKey && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedDayKey(null)}
                  >
                    {t("calendar.showAllDates")}
                  </Button>
                )}
              </div>

              {visibleEvents.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                    <CalendarIcon className="h-8 w-8 text-brand-muted/50" />
                    <p className="text-sm font-semibold text-brand-ink">
                      {t("calendar.emptyTitle")}
                    </p>
                    <p className="text-xs text-brand-muted">{t("calendar.emptyDesc")}</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {visibleEvents.map((ev) => (
                    <Card key={ev.id}>
                      <CardContent className="space-y-3 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={TYPE_BADGE[ev.event_type]}>
                                {t(`calendar.types.${ev.event_type}`)}
                              </Badge>
                              <span className="inline-flex items-center gap-1 text-xs text-brand-muted">
                                <Clock className="h-3.5 w-3.5" />
                                {new Date(ev.start_at).toLocaleString(
                                  isId ? "id-ID" : "en-US",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )}
                              </span>
                            </div>
                            <h3 className="text-sm font-bold text-brand-navy">{ev.title}</h3>
                            {ev.description && (
                              <p className="text-xs text-brand-muted">{ev.description}</p>
                            )}
                            {ev.location_or_link && (
                              <p className="inline-flex items-center gap-1 text-xs text-brand-teal">
                                <MapPin className="h-3.5 w-3.5" />
                                {ev.location_or_link.startsWith("http") ? (
                                  <a
                                    href={ev.location_or_link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="underline"
                                  >
                                    {ev.location_or_link}
                                  </a>
                                ) : (
                                  <span>{ev.location_or_link}</span>
                                )}
                              </p>
                            )}
                          </div>

                          <div className="flex shrink-0 flex-wrap gap-1.5">
                            <Button size="sm" variant="outline" asChild>
                              <a
                                href={calendarService.buildGoogleCalendarUrl(ev)}
                                target="_blank"
                                rel="noreferrer"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                Google
                              </a>
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                calendarService.downloadIcsFile([ev], `event-${ev.id}.ics`)
                              }
                            >
                              <Download className="h-3.5 w-3.5" />
                              .ics
                            </Button>
                            {ev.deletable && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => void deleteMut.mutateAsync(ev.id)}
                                aria-label="Delete event"
                              >
                                <Trash2 className="h-3.5 w-3.5 text-red-600" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add Personal / Mentoring Event Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogTitle>{t("calendar.addEventButton")}</DialogTitle>
          <DialogDescription>{t("calendar.addEventDesc")}</DialogDescription>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.title.trim() || !form.start_at) return;
              void createMut.mutateAsync();
            }}
            className="mt-3 space-y-3.5"
          >
            <div className="space-y-1">
              <Label>{t("calendar.eventTitleLabel")}</Label>
              <Input
                required
                minLength={2}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder={t("calendar.eventTitlePlaceholder")}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>{t("calendar.eventTypeLabel")}</Label>
                <select
                  value={form.event_type}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, event_type: e.target.value as CalendarEventType }))
                  }
                  className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm"
                >
                  <option value="mentoring">{t("calendar.types.mentoring")}</option>
                  <option value="interview">{t("calendar.types.interview")}</option>
                  <option value="learning">{t("calendar.types.learning")}</option>
                  <option value="project_deadline">{t("calendar.types.project_deadline")}</option>
                  <option value="custom">{t("calendar.types.custom")}</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>{t("calendar.eventDateTimeLabel")}</Label>
                <Input
                  required
                  type="datetime-local"
                  value={form.start_at}
                  onChange={(e) => setForm((p) => ({ ...p, start_at: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>{t("calendar.eventLocationLabel")}</Label>
              <Input
                value={form.location_or_link}
                onChange={(e) => setForm((p) => ({ ...p, location_or_link: e.target.value }))}
                placeholder="https://meet.google.com/... atau lokasi"
              />
            </div>

            <div className="space-y-1">
              <Label>{t("calendar.eventDescLabel")}</Label>
              <Textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                {t("actions.cancel")}
              </Button>
              <Button type="submit" variant="navy" disabled={createMut.isPending}>
                {createMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("actions.save")}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
