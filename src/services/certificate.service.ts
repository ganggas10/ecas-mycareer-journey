import { getSupabaseClient } from "@/integrations/supabase/client";
import type { CertificateWithCourse } from "@/services/portfolio.service";

export interface PublicCertificateVerification {
  found: boolean;
  valid: boolean;
  status?: "active" | "revoked";
  source_type?: "assessment" | "course";
  score_percentage?: number | null;
  revoked_reason?: string | null;
  revoked_at?: string | null;
  certificate_number?: string;
  verification_code?: string;
  issued_at?: string;
  issued_by?: string;
  distinction_label?: string | null;
  holder_name?: string;
  holder_avatar_url?: string | null;
  course_title_id?: string;
  course_title_en?: string;
  course_category?: string;
  course_difficulty?: string;
  public_portfolio_slug?: string | null;
}

export interface ClaimedAssessmentCertificateResult {
  id: string;
  user_id: string;
  assessment_id: string;
  attempt_id: string | null;
  source_type: "assessment";
  score_percentage: number | null;
  certificate_number: string;
  verification_code: string;
  issued_at: string;
  status: "active" | "revoked";
  issued_by: string;
  title_id: string;
  title_en: string;
  already_existed: boolean;
}

export interface AdminCertificateRow {
  id: string;
  user_id: string;
  holder_name: string;
  source_type: "assessment" | "course";
  course_id: string | null;
  assessment_id: string | null;
  score_percentage: number | null;
  course_title_id: string;
  course_title_en: string;
  certificate_number: string;
  verification_code: string;
  issued_at: string;
  status: "active" | "revoked";
  revoked_reason: string | null;
  issued_by: string;
}

export const certificateService = {
  buildVerificationUrl(verificationCode: string): string {
    const base =
      (import.meta.env.VITE_APP_URL as string | undefined)?.trim() ||
      (typeof window !== "undefined" ? window.location.origin : "");
    return `${base.replace(/\/$/, "")}/verify/${encodeURIComponent(verificationCode)}`;
  },

  async issueCourseAssessmentCertificate(
    attemptId: string,
  ): Promise<ClaimedAssessmentCertificateResult> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("issue_course_assessment_certificate", {
      _attempt_id: attemptId,
    });
    if (error) throw error;
    return data as unknown as ClaimedAssessmentCertificateResult;
  },

  async claimAssessmentCertificate(
    attemptId: string,
  ): Promise<ClaimedAssessmentCertificateResult> {
    return this.issueCourseAssessmentCertificate(attemptId);
  },

  async listMyCertificates(userId: string): Promise<CertificateWithCourse[]> {
    const client = getSupabaseClient();
    const { data: rows, error } = await client
      .from("certificates")
      .select("*")
      .eq("user_id", userId)
      .order("issued_at", { ascending: false });
    if (error) throw error;
    const raw = rows ?? [];
    if (raw.length === 0) return [];

    const assessmentIds = Array.from(
      new Set(raw.map((r) => r.assessment_id).filter((id): id is string => Boolean(id))),
    );
    const courseIds = Array.from(
      new Set(raw.map((r) => r.course_id).filter((id): id is string => Boolean(id))),
    );

    const [asmRes, crsRes] = await Promise.all([
      assessmentIds.length > 0
        ? client.from("assessments").select("id, title_id, title_en").in("id", assessmentIds)
        : Promise.resolve({ data: [] as Array<{ id: string; title_id: string; title_en: string }> }),
      courseIds.length > 0
        ? client.from("courses").select("id, title_id, title_en").in("id", courseIds)
        : Promise.resolve({ data: [] as Array<{ id: string; title_id: string; title_en: string }> }),
    ]);

    const asmMap = new Map(
      (asmRes.data ?? []).map((a) => [a.id, { title_id: a.title_id, title_en: a.title_en }]),
    );
    const crsMap = new Map(
      (crsRes.data ?? []).map((c) => [c.id, { title_id: c.title_id, title_en: c.title_en }]),
    );

    return raw.map((cert) => {
      const fromAsm = cert.assessment_id ? asmMap.get(cert.assessment_id) : undefined;
      const fromCrs = cert.course_id ? crsMap.get(cert.course_id) : undefined;
      return {
        ...cert,
        course_title_id: fromAsm?.title_id ?? fromCrs?.title_id ?? "Asesmen MyCareer Journey",
        course_title_en: fromAsm?.title_en ?? fromCrs?.title_en ?? "MyCareer Journey Assessment",
      };
    });
  },

  async publicVerifyCertificate(code: string): Promise<PublicCertificateVerification> {
    const client = getSupabaseClient();
    const clean = code.trim();
    if (!clean) return { found: false, valid: false };
    const { data, error } = await client.rpc("public_verify_certificate", {
      _code: clean,
    });
    if (error) throw error;
    return (data as unknown as PublicCertificateVerification) ?? { found: false, valid: false };
  },

  async adminListCertificates(): Promise<AdminCertificateRow[]> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("admin_list_certificates");
    if (error) throw error;
    return (data ?? []) as unknown as AdminCertificateRow[];
  },

  async adminManageCertificate(params: {
    action: "issue" | "revoke" | "restore";
    userId?: string;
    courseId?: string;
    certificateId?: string;
    reason?: string;
  }): Promise<void> {
    const client = getSupabaseClient();
    const { error } = await client.rpc("admin_manage_certificate", {
      _action: params.action,
      _user_id: params.userId ?? null,
      _course_id: params.courseId ?? null,
      _certificate_id: params.certificateId ?? null,
      _reason: params.reason ?? null,
    });
    if (error) throw error;
  },
};
