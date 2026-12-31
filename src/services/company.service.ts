import { getSupabaseClient } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/types/database";

export type CompanyRow = Database["public"]["Tables"]["companies"]["Row"];
export type JobPostingRow = Database["public"]["Tables"]["job_postings"]["Row"];
export type JobApplicationRow = Database["public"]["Tables"]["job_applications"]["Row"];
export type TalentInvitationRow = Database["public"]["Tables"]["talent_invitations"]["Row"];
export type CompanyProjectRow = Database["public"]["Tables"]["projects"]["Row"];
export type CompanyInterviewRow = Database["public"]["Tables"]["company_interviews"]["Row"];
export type CompanyFavoriteRow = Database["public"]["Tables"]["company_favorite_talents"]["Row"];

export interface CompanyInterviewItem extends CompanyInterviewRow {
  job_title: string;
  candidate_name: string;
}

export interface OpenTalentItem {
  candidate_user_id: string;
  full_name: string;
  avatar_url: string | null;
  location: string;
  education_level: string;
  experience_level: string;
  public_slug: string;
  headline: string;
  professional_summary: string;
  skills: string[];
  approved_projects_count: number;
  verified_certificates_count: number;
}

export interface ApplicantVerifiedSummary {
  full_name: string;
  username: string | null;
  avatar_url: string | null;
  location: string;
  occupation: string;
  education_level: string;
  experience_level: string;
  educations: Array<{ school: string; degree: string; field: string; year: string }>;
  experiences: Array<{ title: string; company: string; period: string; description: string }>;
  public_slug: string | null;
  headline: string;
  professional_summary: string;
  contact_email: string | null;
  skills: string[];
  approved_projects_count: number;
  certificates: Array<{
    certificate_number: string;
    verification_code: string;
    issued_at: string;
    course_title_id: string;
    course_title_en: string;
  }>;
  portfolio_items: Array<{ title: string; category: string; external_url: string | null }>;
  status_history: Array<{
    previous_status: string | null;
    new_status: string;
    notes: string | null;
    created_at: string;
  }>;
}

export interface CompanyApplicationItem extends JobApplicationRow {
  job_title: string;
  applicant_name: string;
  applicant_avatar: string | null;
  applicant_location: string;
}

export interface CompanyOverviewData {
  company: CompanyRow | null;
  stats: {
    totalJobs: number;
    liveJobs: number;
    pendingJobs: number;
    totalApplicants: number;
    newApplicants: number;
    inReviewStage: number;
    shortlistedStage: number;
    interviewStage: number;
    hiredStage: number;
    rejectedStage: number;
    invitationsSent: number;
    proposedProjects: number;
  };
  pipelineChart: Array<{ stage: string; count: number }>;
  recentApplicants: CompanyApplicationItem[];
}

export interface CertificateVerificationResult {
  valid: boolean;
  certificate_number?: string;
  verification_code?: string;
  issued_at?: string;
  holder_name?: string;
  course_title_id?: string;
  course_title_en?: string;
}

export function parseJsonStringList(raw: Json | undefined): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === "string").map((s) => s.trim()).filter(Boolean);
}

const MAX_LOGO_BYTES = 3 * 1024 * 1024;
const ALLOWED_LOGO_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const companyService = {
  async getMyCompany(userId: string): Promise<CompanyRow | null> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("companies")
      .select("*")
      .eq("owner_user_id", userId)
      .maybeSingle();
    if (error) throw error;
    return (data as CompanyRow | null) ?? null;
  },

  async registerCompany(payload: {
    name: string;
    industry: string;
    company_size: "1-10" | "11-50" | "51-200" | "201-500" | "500+";
    location: string;
    website_url?: string | null;
    contact_email: string;
    description: string;
    tagline?: string;
    verification_document_url?: string | null;
  }): Promise<CompanyRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("register_company_account", {
      _name: payload.name.trim(),
      _industry: payload.industry,
      _company_size: payload.company_size,
      _location: payload.location.trim(),
      _website_url: payload.website_url?.trim() || null,
      _contact_email: payload.contact_email.trim(),
      _description: payload.description.trim(),
      _tagline: payload.tagline?.trim() || "",
      _verification_document_url: payload.verification_document_url?.trim() || null,
    });
    if (error) throw error;
    return data as CompanyRow;
  },

  async updateMyCompany(
    companyId: string,
    payload: {
      name: string;
      tagline: string;
      description: string;
      industry: string;
      company_size: "1-10" | "11-50" | "51-200" | "201-500" | "500+";
      location: string;
      phone?: string;
      address?: string;
      website_url: string | null;
      contact_email: string;
      logo_url?: string | null;
      verification_document_url: string | null;
    },
  ): Promise<CompanyRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("companies")
      .update({
        name: payload.name.trim(),
        tagline: payload.tagline.trim(),
        description: payload.description.trim(),
        industry: payload.industry,
        company_size: payload.company_size,
        location: payload.location.trim(),
        ...(payload.phone !== undefined ? { phone: payload.phone.trim() } : {}),
        ...(payload.address !== undefined ? { address: payload.address.trim() } : {}),
        website_url: payload.website_url?.trim() || null,
        contact_email: payload.contact_email.trim(),
        ...(payload.logo_url !== undefined ? { logo_url: payload.logo_url } : {}),
        verification_document_url: payload.verification_document_url?.trim() || null,
      })
      .eq("id", companyId)
      .select("*")
      .single();
    if (error) throw error;
    return data as CompanyRow;
  },

  async uploadCompanyLogo(userId: string, file: File): Promise<string> {
    if (!ALLOWED_LOGO_MIMES.has(file.type)) {
      throw new Error("INVALID_IMAGE_TYPE");
    }
    if (file.size > MAX_LOGO_BYTES) {
      throw new Error("IMAGE_TOO_LARGE");
    }

    const supabase = getSupabaseClient();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
    const objectPath = `${userId}/logo_${Date.now()}_${safeName}`;
    const { error } = await supabase.storage
      .from("company-assets")
      .upload(objectPath, file, { contentType: file.type, upsert: true });
    if (error) throw error;

    const { data } = supabase.storage.from("company-assets").getPublicUrl(objectPath);
    return data.publicUrl;
  },

  async getOverview(userId: string): Promise<CompanyOverviewData> {
    const company = await this.getMyCompany(userId);
    if (!company) {
      return {
        company: null,
        stats: {
          totalJobs: 0,
          liveJobs: 0,
          pendingJobs: 0,
          totalApplicants: 0,
          newApplicants: 0,
          inReviewStage: 0,
          shortlistedStage: 0,
          interviewStage: 0,
          hiredStage: 0,
          rejectedStage: 0,
          invitationsSent: 0,
          proposedProjects: 0,
        },
        pipelineChart: [],
        recentApplicants: [],
      };
    }

    const supabase = getSupabaseClient();
    const [jobsRes, appsRes, invsRes, projsRes] = await Promise.all([
      supabase.from("job_postings").select("id, title, status, moderation_status").eq("company_id", company.id),
      supabase
        .from("job_applications")
        .select("*")
        .eq("company_id", company.id)
        .order("created_at", { ascending: false }),
      supabase.from("talent_invitations").select("id", { count: "exact", head: true }).eq("company_id", company.id),
      supabase.from("projects").select("id", { count: "exact", head: true }).eq("company_id", company.id),
    ]);

    if (jobsRes.error) throw jobsRes.error;
    if (appsRes.error) throw appsRes.error;

    const jobs = jobsRes.data ?? [];
    const jobTitleMap = new Map(jobs.map((j) => [j.id, j.title]));
    const apps = (appsRes.data ?? []) as JobApplicationRow[];

    const recentSlice = apps.slice(0, 6);
    const enrichedRecent: CompanyApplicationItem[] = await Promise.all(
      recentSlice.map(async (app) => {
        let applicantName = "Kandidat";
        let applicantAvatar: string | null = null;
        let applicantLocation = "";
        try {
          const summary = await this.getApplicantVerifiedSummary(app.id);
          applicantName = summary.full_name;
          applicantAvatar = summary.avatar_url;
          applicantLocation = summary.location;
        } catch {
          // Graceful fallback if profile unavailable
        }
        return {
          ...app,
          job_title: jobTitleMap.get(app.job_id) ?? "Lowongan",
          applicant_name: applicantName,
          applicant_avatar: applicantAvatar,
          applicant_location: applicantLocation,
        };
      }),
    );

    const newCount = apps.filter((a) => a.status === "submitted").length;
    const reviewCount = apps.filter((a) => a.status === "reviewed").length;
    const shortlistCount = apps.filter((a) => a.status === "shortlisted").length;
    const interviewCount = apps.filter((a) => a.status === "interview").length;
    const hiredCount = apps.filter((a) => a.status === "offered").length;
    const rejectedCount = apps.filter((a) => a.status === "rejected").length;

    return {
      company,
      stats: {
        totalJobs: jobs.length,
        liveJobs: jobs.filter((j) => j.status === "open" && j.moderation_status === "approved").length,
        pendingJobs: jobs.filter((j) => j.moderation_status === "pending").length,
        totalApplicants: apps.length,
        newApplicants: newCount,
        inReviewStage: reviewCount,
        shortlistedStage: shortlistCount,
        interviewStage: interviewCount,
        hiredStage: hiredCount,
        rejectedStage: rejectedCount,
        invitationsSent: invsRes.count ?? 0,
        proposedProjects: projsRes.count ?? 0,
      },
      pipelineChart: [
        { stage: "submitted", count: newCount },
        { stage: "reviewed", count: reviewCount },
        { stage: "shortlisted", count: shortlistCount },
        { stage: "interview", count: interviewCount },
        { stage: "offered", count: hiredCount },
        { stage: "rejected", count: rejectedCount },
      ],
      recentApplicants: enrichedRecent,
    };
  },

  async listMyJobs(companyId: string): Promise<JobPostingRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("job_postings")
      .select("*")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as JobPostingRow[];
  },

  async saveJob(
    companyId: string,
    payload: {
      id?: string;
      career_path_id: string | null;
      category?: string;
      title: string;
      description: string;
      requirements: string[];
      responsibilities: string[];
      skills: string[];
      min_education?: string;
      experience_required?: string;
      employment_type: JobPostingRow["employment_type"];
      work_mode: JobPostingRow["work_mode"];
      location: string;
      salary_min: number | null;
      salary_max: number | null;
      recommended_min_level: number;
      beginner_friendly: boolean;
      status: JobPostingRow["status"];
      application_deadline?: string | null;
      expires_at: string | null;
    },
  ): Promise<JobPostingRow> {
    const supabase = getSupabaseClient();
    const record = {
      company_id: companyId,
      career_path_id: payload.career_path_id || null,
      category: payload.category?.trim() || "technology",
      title: payload.title.trim(),
      description: payload.description.trim(),
      requirements: payload.requirements as unknown as Json,
      responsibilities: payload.responsibilities as unknown as Json,
      skills: payload.skills as unknown as Json,
      min_education: payload.min_education?.trim() || "",
      experience_required: payload.experience_required?.trim() || "",
      employment_type: payload.employment_type,
      work_mode: payload.work_mode,
      location: payload.location.trim(),
      salary_min: payload.salary_min,
      salary_max: payload.salary_max,
      recommended_min_level: payload.recommended_min_level,
      beginner_friendly: payload.beginner_friendly,
      status: payload.status,
      application_deadline: payload.application_deadline || null,
      expires_at: payload.expires_at || null,
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from("job_postings")
        .update(record)
        .eq("id", payload.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as JobPostingRow;
    }

    const { data, error } = await supabase
      .from("job_postings")
      .insert(record)
      .select("*")
      .single();
    if (error) throw error;
    return data as JobPostingRow;
  },

  async deleteJob(jobId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("job_postings").delete().eq("id", jobId);
    if (error) throw error;
  },

  async listCompanyApplications(companyId: string): Promise<CompanyApplicationItem[]> {
    const supabase = getSupabaseClient();
    const [jobsRes, appsRes] = await Promise.all([
      supabase.from("job_postings").select("id, title").eq("company_id", companyId),
      supabase
        .from("job_applications")
        .select("*")
        .eq("company_id", companyId)
        .order("created_at", { ascending: false }),
    ]);

    if (jobsRes.error) throw jobsRes.error;
    if (appsRes.error) throw appsRes.error;

    const jobTitleMap = new Map((jobsRes.data ?? []).map((j) => [j.id, j.title]));
    const apps = (appsRes.data ?? []) as JobApplicationRow[];

    return Promise.all(
      apps.map(async (app) => {
        let applicantName = "Kandidat";
        let applicantAvatar: string | null = null;
        let applicantLocation = "";
        try {
          const summary = await this.getApplicantVerifiedSummary(app.id);
          applicantName = summary.full_name;
          applicantAvatar = summary.avatar_url;
          applicantLocation = summary.location;
        } catch {
          // fallback
        }
        return {
          ...app,
          job_title: jobTitleMap.get(app.job_id) ?? "Lowongan",
          applicant_name: applicantName,
          applicant_avatar: applicantAvatar,
          applicant_location: applicantLocation,
        };
      }),
    );
  },

  async getApplicantVerifiedSummary(applicationId: string): Promise<ApplicantVerifiedSummary> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("company_get_applicant_verified_summary", {
      _application_id: applicationId,
    });
    if (error) throw error;
    const raw = (data ?? {}) as Record<string, unknown>;
    return {
      full_name: String(raw.full_name ?? "Kandidat"),
      username: typeof raw.username === "string" ? raw.username : null,
      avatar_url: typeof raw.avatar_url === "string" ? raw.avatar_url : null,
      location: String(raw.location ?? ""),
      occupation: String(raw.occupation ?? ""),
      education_level: String(raw.education_level ?? ""),
      experience_level: String(raw.experience_level ?? "beginner"),
      educations: Array.isArray(raw.educations)
        ? (raw.educations as ApplicantVerifiedSummary["educations"])
        : [],
      experiences: Array.isArray(raw.experiences)
        ? (raw.experiences as ApplicantVerifiedSummary["experiences"])
        : [],
      public_slug: typeof raw.public_slug === "string" ? raw.public_slug : null,
      headline: String(raw.headline ?? ""),
      professional_summary: String(raw.professional_summary ?? ""),
      contact_email: typeof raw.contact_email === "string" ? raw.contact_email : null,
      skills: Array.isArray(raw.skills) ? raw.skills.filter((s): s is string => typeof s === "string") : [],
      approved_projects_count: Number(raw.approved_projects_count ?? 0),
      certificates: Array.isArray(raw.certificates)
        ? (raw.certificates as ApplicantVerifiedSummary["certificates"])
        : [],
      portfolio_items: Array.isArray(raw.portfolio_items)
        ? (raw.portfolio_items as ApplicantVerifiedSummary["portfolio_items"])
        : [],
      status_history: Array.isArray(raw.status_history)
        ? (raw.status_history as ApplicantVerifiedSummary["status_history"])
        : [],
    };
  },

  async updateApplicationStatus(payload: {
    applicationId: string;
    status: "submitted" | "reviewed" | "shortlisted" | "interview" | "offered" | "rejected";
    companyNotes?: string | null;
    interviewScheduledAt?: string | null;
    interviewLink?: string | null;
  }): Promise<JobApplicationRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("company_update_application_status", {
      _application_id: payload.applicationId,
      _status: payload.status,
      _company_notes: payload.companyNotes?.trim() || null,
      _interview_scheduled_at: payload.interviewScheduledAt || null,
      _interview_link: payload.interviewLink?.trim() || null,
    });
    if (error) throw error;
    return data as JobApplicationRow;
  },

  async verifyCertificateCode(code: string): Promise<CertificateVerificationResult> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("verify_certificate_code", {
      _verification_code: code.trim(),
    });
    if (error) throw error;
    return (data ?? { valid: false }) as unknown as CertificateVerificationResult;
  },

  async searchOpenTalents(filters: {
    search?: string;
    skill?: string;
    location?: string;
    limit?: number;
  }): Promise<OpenTalentItem[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("company_search_open_talents", {
      _search: filters.search?.trim() || "",
      _skill: filters.skill?.trim() || "",
      _location: filters.location?.trim() || "",
      _limit: filters.limit ?? 30,
    });
    if (error) throw error;
    return (data ?? []).map((row) => ({
      ...row,
      skills: parseJsonStringList(row.skills),
      approved_projects_count: Number(row.approved_projects_count ?? 0),
      verified_certificates_count: Number(row.verified_certificates_count ?? 0),
    }));
  },

  async listSentInvitations(companyId: string): Promise<TalentInvitationRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("talent_invitations")
      .select("*")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as TalentInvitationRow[];
  },

  async sendTalentInvitation(payload: {
    candidateUserId: string;
    message: string;
    jobId?: string | null;
  }): Promise<TalentInvitationRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("company_send_talent_invitation", {
      _candidate_user_id: payload.candidateUserId,
      _message: payload.message.trim(),
      _job_id: payload.jobId || null,
    });
    if (error) throw error;
    return data as TalentInvitationRow;
  },

  async listCompanyProjects(companyId: string): Promise<CompanyProjectRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("company_id", companyId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as CompanyProjectRow[];
  },

  async proposeRealWorldProject(
    companyId: string,
    payload: {
      title_id: string;
      title_en: string;
      description_id: string;
      description_en: string;
      category: string;
      difficulty: string;
      instructions: string[];
    },
  ): Promise<CompanyProjectRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("projects")
      .insert({
        company_id: companyId,
        title_id: payload.title_id.trim(),
        title_en: payload.title_en.trim(),
        description_id: payload.description_id.trim(),
        description_en: payload.description_en.trim(),
        category: payload.category,
        difficulty: payload.difficulty,
        project_type: "real_world",
        instructions: payload.instructions as unknown as Json,
        approval_status: "pending",
        is_published: false,
      })
      .select("*")
      .single();
    if (error) throw error;
    return data as CompanyProjectRow;
  },

  async listCompanyInterviews(companyId: string): Promise<CompanyInterviewItem[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("company_interviews")
      .select("*")
      .eq("company_id", companyId)
      .order("scheduled_at", { ascending: false });
    if (error) throw error;
    const rows = (data ?? []) as CompanyInterviewRow[];
    if (rows.length === 0) return [];

    const [jobsRes, profilesRes] = await Promise.all([
      supabase.from("job_postings").select("id, title").in("id", Array.from(new Set(rows.map((r) => r.job_id)))),
      supabase.from("profiles").select("id, full_name").in("id", Array.from(new Set(rows.map((r) => r.candidate_user_id)))),
    ]);
    const jobMap = new Map((jobsRes.data ?? []).map((j) => [j.id, j.title]));
    const profMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p.full_name]));

    return rows.map((r) => ({
      ...r,
      job_title: jobMap.get(r.job_id) ?? "Lowongan",
      candidate_name: profMap.get(r.candidate_user_id) || "Kandidat",
    }));
  },

  async scheduleInterview(payload: {
    applicationId: string;
    scheduledAt: string;
    interviewMode: "online" | "offline";
    meetingLinkOrLocation: string;
    notes?: string | null;
    interviewId?: string | null;
    status?: "scheduled" | "rescheduled" | "completed" | "cancelled";
  }): Promise<CompanyInterviewRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("company_schedule_interview", {
      _application_id: payload.applicationId,
      _scheduled_at: payload.scheduledAt,
      _interview_mode: payload.interviewMode,
      _meeting_link_or_location: payload.meetingLinkOrLocation.trim(),
      _notes: payload.notes?.trim() || null,
      _interview_id: payload.interviewId || null,
      _status: payload.status ?? "scheduled",
    });
    if (error) throw error;
    return data as CompanyInterviewRow;
  },

  async listFavoriteTalentIds(companyId: string): Promise<string[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("company_favorite_talents")
      .select("candidate_user_id")
      .eq("company_id", companyId);
    if (error) throw error;
    return (data ?? []).map((r) => r.candidate_user_id);
  },

  async toggleFavoriteTalent(companyId: string, candidateUserId: string, currentlyFav: boolean): Promise<void> {
    const supabase = getSupabaseClient();
    if (currentlyFav) {
      const { error } = await supabase
        .from("company_favorite_talents")
        .delete()
        .eq("company_id", companyId)
        .eq("candidate_user_id", candidateUserId);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from("company_favorite_talents")
        .insert({ company_id: companyId, candidate_user_id: candidateUserId });
      if (error) throw error;
    }
  },
};
