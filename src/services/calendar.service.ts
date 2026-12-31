import { getSupabaseClient } from "@/integrations/supabase/client";
import { careerService } from "@/services/career.service";
import { companyService } from "@/services/company.service";

export type CalendarEventType =
  | "interview"
  | "mentoring"
  | "project_deadline"
  | "learning"
  | "custom";

export interface UnifiedCalendarEvent {
  id: string;
  source: "custom" | "interview" | "project";
  event_type: CalendarEventType;
  title: string;
  description: string;
  start_at: string;
  end_at: string | null;
  location_or_link: string;
  deletable: boolean;
}

function formatIcsUtc(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getUTCFullYear().toString() +
    pad(d.getUTCMonth() + 1) +
    pad(d.getUTCDate()) +
    "T" +
    pad(d.getUTCHours()) +
    pad(d.getUTCMinutes()) +
    pad(d.getUTCSeconds()) +
    "Z"
  );
}

function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

export const calendarService = {
  buildGoogleCalendarUrl(ev: UnifiedCalendarEvent): string {
    const start = formatIcsUtc(ev.start_at);
    const endIso =
      ev.end_at || new Date(new Date(ev.start_at).getTime() + 60 * 60 * 1000).toISOString();
    const end = formatIcsUtc(endIso);
    const params = new URLSearchParams({
      action: "TEMPLATE",
      text: ev.title,
      dates: `${start}/${end}`,
      details: ev.description || "ECAS MyCareer Schedule",
      location: ev.location_or_link || "",
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  },

  downloadIcsFile(events: UnifiedCalendarEvent[], filename = "ecas-mycareer-schedule.ics"): void {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ECAS MyCareer//Career Calendar//EN",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
    ];

    for (const ev of events) {
      const start = formatIcsUtc(ev.start_at);
      const endIso =
        ev.end_at || new Date(new Date(ev.start_at).getTime() + 60 * 60 * 1000).toISOString();
      const end = formatIcsUtc(endIso);
      lines.push("BEGIN:VEVENT");
      lines.push(`UID:${ev.id}@ecasmycareer`);
      lines.push(`DTSTAMP:${formatIcsUtc(new Date().toISOString())}`);
      lines.push(`DTSTART:${start}`);
      lines.push(`DTEND:${end}`);
      lines.push(`SUMMARY:${escapeIcsText(ev.title)}`);
      if (ev.description) lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`);
      if (ev.location_or_link) lines.push(`LOCATION:${escapeIcsText(ev.location_or_link)}`);
      lines.push("END:VEVENT");
    }

    lines.push("END:VCALENDAR");
    const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  },

  async listUnifiedEvents(
    userId: string,
    role: "user" | "company",
    companyId?: string | null,
  ): Promise<UnifiedCalendarEvent[]> {
    const client = getSupabaseClient();
    const events: UnifiedCalendarEvent[] = [];

    // 1. Custom / mentoring / learning events stored by user
    const { data: customRows, error: customErr } = await client
      .from("user_calendar_events")
      .select("*")
      .eq("user_id", userId)
      .order("start_at", { ascending: true });
    if (customErr) throw customErr;

    for (const row of customRows ?? []) {
      events.push({
        id: row.id,
        source: "custom",
        event_type: row.event_type,
        title: row.title,
        description: row.description,
        start_at: row.start_at,
        end_at: row.end_at,
        location_or_link: row.location_or_link,
        deletable: true,
      });
    }

    // 2. Role-specific live platform events (interviews & deadlines)
    if (role === "company" && companyId) {
      try {
        const interviews = await companyService.listCompanyInterviews(companyId);
        for (const iv of interviews) {
          if (iv.status === "cancelled") continue;
          events.push({
            id: `iv-${iv.id}`,
            source: "interview",
            event_type: "interview",
            title: `Wawancara: ${iv.candidate_name} (${iv.job_title})`,
            description: iv.notes || `Metode: ${iv.interview_mode}`,
            start_at: iv.scheduled_at,
            end_at: null,
            location_or_link: iv.meeting_link_or_location || "",
            deletable: false,
          });
        }
      } catch {
        // tolerate missing interview rows
      }
    } else {
      try {
        const [interviews, savedJobsRes] = await Promise.all([
          careerService.listMyInterviews(userId),
          client
            .from("saved_jobs")
            .select("job_id")
            .eq("user_id", userId),
        ]);

        for (const iv of interviews) {
          if (iv.status === "cancelled") continue;
          events.push({
            id: `iv-${iv.id}`,
            source: "interview",
            event_type: "interview",
            title: `Wawancara: ${iv.job_title} — ${iv.company_name}`,
            description: iv.notes || `Metode: ${iv.interview_mode}`,
            start_at: iv.scheduled_at,
            end_at: null,
            location_or_link: iv.meeting_link_or_location || "",
            deletable: false,
          });
        }

        const savedJobIds = (savedJobsRes.data ?? []).map((s) => s.job_id);
        if (savedJobIds.length > 0) {
          const { data: jobs } = await client
            .from("job_postings")
            .select("id, title, application_deadline")
            .in("id", savedJobIds)
            .not("application_deadline", "is", null);

          for (const j of jobs ?? []) {
            if (!j.application_deadline) continue;
            events.push({
              id: `job-dl-${j.id}`,
              source: "project",
              event_type: "project_deadline",
              title: `Batas Lamaran: ${j.title}`,
              description: "Batas akhir pendaftaran lowongan tersimpan di Pusat Karier.",
              start_at: new Date(`${j.application_deadline}T17:00:00`).toISOString(),
              end_at: null,
              location_or_link: "/dashboard/career",
              deletable: false,
            });
          }
        }
      } catch {
        // tolerate partial data
      }
    }

    return events.sort(
      (a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime(),
    );
  },

  async createEvent(
    userId: string,
    payload: {
      title: string;
      description: string;
      event_type: CalendarEventType;
      start_at: string;
      end_at?: string | null;
      location_or_link?: string;
    },
  ): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client.from("user_calendar_events").insert({
      user_id: userId,
      title: payload.title.trim(),
      description: payload.description.trim(),
      event_type: payload.event_type,
      start_at: new Date(payload.start_at).toISOString(),
      end_at: payload.end_at ? new Date(payload.end_at).toISOString() : null,
      location_or_link: (payload.location_or_link || "").trim(),
    });
    if (error) throw error;
  },

  async deleteEvent(eventId: string): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client.from("user_calendar_events").delete().eq("id", eventId);
    if (error) throw error;
  },
};
