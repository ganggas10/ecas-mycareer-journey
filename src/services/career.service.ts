import { getSupabaseClient } from "@/integrations/supabase/client";
import type {
  CompanyInterviewRow,
  CompanyRow,
  JobApplicationRow,
  JobPostingRow,
  TalentInvitationRow,
} from "@/services/company.service";

export interface MyInterviewWithDetails extends CompanyInterviewRow {
  company_name: string;
  job_title: string;
}

export interface VerifiedJobWithCompany extends JobPostingRow {
  company: Pick<
    CompanyRow,
    "id" | "name" | "slug" | "industry" | "location" | "logo_url" | "website_url" | "company_size"
  >;
}

export interface MyApplicationWithDetails extends JobApplicationRow {
  job_title: string;
  job_employment_type: JobPostingRow["employment_type"];
  job_work_mode: JobPostingRow["work_mode"];
  job_location: string;
  company_name: string;
  company_logo_url: string | null;
}

export interface MyInvitationWithCompany extends TalentInvitationRow {
  company_name: string;
  company_industry: string;
  company_logo_url: string | null;
  job_title: string | null;
}

export const careerService = {
  async listVerifiedJobs(): Promise<VerifiedJobWithCompany[]> {
    const supabase = getSupabaseClient();
    const { data: jobs, error: jobsErr } = await supabase
      .from("job_postings")
      .select("*")
      .eq("status", "open")
      .eq("moderation_status", "approved")
      .order("created_at", { ascending: false });

    if (jobsErr) throw jobsErr;
    const rows = (jobs ?? []) as JobPostingRow[];
    if (rows.length === 0) return [];

    const companyIds = Array.from(new Set(rows.map((r) => r.company_id)));
    const { data: companies, error: compErr } = await supabase
      .from("companies")
      .select("id, name, slug, industry, location, logo_url, website_url, company_size, verification_status")
      .in("id", companyIds)
      .eq("verification_status", "verified");

    if (compErr) throw compErr;
    const compMap = new Map((companies ?? []).map((c) => [c.id, c]));

    return rows
      .filter((r) => compMap.has(r.company_id))
      .map((r) => {
        const c = compMap.get(r.company_id)!;
        return {
          ...r,
          company: {
            id: c.id,
            name: c.name,
            slug: c.slug,
            industry: c.industry,
            location: c.location,
            logo_url: c.logo_url,
            website_url: c.website_url,
            company_size: c.company_size,
          },
        };
      });
  },

  async applyToJob(payload: {
    jobId: string;
    coverNote: string;
    resumeUrl?: string | null;
  }): Promise<JobApplicationRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("submit_job_application", {
      _job_id: payload.jobId,
      _cover_note: payload.coverNote.trim(),
      _resume_url: payload.resumeUrl?.trim() || null,
    });
    if (error) throw error;
    return data as JobApplicationRow;
  },

  async listMyApplications(userId: string): Promise<MyApplicationWithDetails[]> {
    const supabase = getSupabaseClient();
    const { data: apps, error: appsErr } = await supabase
      .from("job_applications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (appsErr) throw appsErr;
    const rows = (apps ?? []) as JobApplicationRow[];
    if (rows.length === 0) return [];

    const jobIds = Array.from(new Set(rows.map((a) => a.job_id)));
    const companyIds = Array.from(new Set(rows.map((a) => a.company_id)));

    const [jobsRes, compsRes] = await Promise.all([
      supabase.from("job_postings").select("id, title, employment_type, work_mode, location").in("id", jobIds),
      supabase.from("companies").select("id, name, logo_url").in("id", companyIds),
    ]);

    const jobMap = new Map((jobsRes.data ?? []).map((j) => [j.id, j]));
    const compMap = new Map((compsRes.data ?? []).map((c) => [c.id, c]));

    return rows.map((a) => {
      const job = jobMap.get(a.job_id);
      const comp = compMap.get(a.company_id);
      return {
        ...a,
        job_title: job?.title ?? "Lowongan",
        job_employment_type: job?.employment_type ?? "full_time",
        job_work_mode: job?.work_mode ?? "hybrid",
        job_location: job?.location ?? "",
        company_name: comp?.name ?? "Perusahaan",
        company_logo_url: comp?.logo_url ?? null,
      };
    });
  },

  async withdrawApplication(applicationId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("job_applications")
      .update({ status: "withdrawn" })
      .eq("id", applicationId);
    if (error) throw error;
  },

  async listMyInvitations(userId: string): Promise<MyInvitationWithCompany[]> {
    const supabase = getSupabaseClient();
    const { data: invs, error: invErr } = await supabase
      .from("talent_invitations")
      .select("*")
      .eq("candidate_user_id", userId)
      .order("created_at", { ascending: false });

    if (invErr) throw invErr;
    const rows = (invs ?? []) as TalentInvitationRow[];
    if (rows.length === 0) return [];

    const companyIds = Array.from(new Set(rows.map((i) => i.company_id)));
    const jobIds = Array.from(new Set(rows.map((i) => i.job_id).filter((id): id is string => Boolean(id))));

    const [compsRes, jobsRes] = await Promise.all([
      supabase.from("companies").select("id, name, industry, logo_url").in("id", companyIds),
      jobIds.length > 0
        ? supabase.from("job_postings").select("id, title").in("id", jobIds)
        : Promise.resolve({ data: [] as Array<{ id: string; title: string }>, error: null }),
    ]);

    const compMap = new Map((compsRes.data ?? []).map((c) => [c.id, c]));
    const jobMap = new Map((jobsRes.data ?? []).map((j) => [j.id, j.title]));

    return rows.map((i) => {
      const comp = compMap.get(i.company_id);
      return {
        ...i,
        company_name: comp?.name ?? "Perusahaan",
        company_industry: comp?.industry ?? "",
        company_logo_url: comp?.logo_url ?? null,
        job_title: i.job_id ? (jobMap.get(i.job_id) ?? null) : null,
      };
    });
  },

  async respondToInvitation(invitationId: string, status: "accepted" | "declined"): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.rpc("user_respond_talent_invitation", {
      _invitation_id: invitationId,
      _status: status,
    });
    if (error) throw error;
  },

  async reportCompanyOrJob(
    userId: string,
    payload: {
      companyId?: string | null;
      jobId?: string | null;
      reason: string;
      details: string;
    },
  ): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("company_reports").insert({
      reporter_user_id: userId,
      company_id: payload.companyId || null,
      job_id: payload.jobId || null,
      reason: payload.reason.trim(),
      details: payload.details.trim(),
      status: "open",
    });
    if (error) throw error;
  },

  async listSavedJobIds(userId: string): Promise<string[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("saved_jobs")
      .select("job_id")
      .eq("user_id", userId);
    if (error) throw error;
    return (data ?? []).map((r) => r.job_id);
  },

  async toggleSaveJob(userId: string, jobId: string, currentlySaved: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    if (currentlySaved) {
      const { error } = await supabase
        .from("saved_jobs")
        .delete()
        .eq("user_id", userId)
        .eq("job_id", jobId);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("saved_jobs")
        .insert({ user_id: userId, job_id: jobId });
      if (error) throw error;
    }
  },

  async listMyInterviews(userId: string): Promise<MyInterviewWithDetails[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("company_interviews")
      .select("*")
      .eq("candidate_user_id", userId)
      .order("scheduled_at", { ascending: true });
    if (error) throw error;
    const rows = (data ?? []) as CompanyInterviewRow[];
    if (rows.length === 0) return [];

    const [compsRes, jobsRes] = await Promise.all([
      supabase.from("companies").select("id, name").in("id", Array.from(new Set(rows.map((r) => r.company_id)))),
      supabase.from("job_postings").select("id, title").in("id", Array.from(new Set(rows.map((r) => r.job_id)))),
    ]);
    const compMap = new Map((compsRes.data ?? []).map((c) => [c.id, c.name]));
    const jobMap = new Map((jobsRes.data ?? []).map((j) => [j.id, j.title]));

    return rows.map((r) => ({
      ...r,
      company_name: compMap.get(r.company_id) ?? "Perusahaan",
      job_title: jobMap.get(r.job_id) ?? "Lowongan",
    }));
  },
};
