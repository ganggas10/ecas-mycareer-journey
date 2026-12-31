import { getSupabaseClient } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/types/database";

export type UserResumeRow = Database["public"]["Tables"]["user_resumes"]["Row"];
export type ResumeTemplate = "ats_classic" | "modern_executive" | "tech_clean";

export interface ResumeEducationItem {
  school: string;
  degree: string;
  field: string;
  year: string;
}

export interface ResumeExperienceItem {
  title: string;
  company: string;
  period: string;
  description: string;
}

export interface ResumeProjectItem {
  title: string;
  description: string;
  category: string;
  external_url: string | null;
  skills: string[];
}

export interface ResumeCertificateItem {
  certificate_number: string;
  verification_code: string;
  issued_at: string;
  score_percentage: number | null;
  title_id: string;
  title_en: string;
}

export interface ResumeSnapshot {
  share_token: string;
  is_shareable: boolean;
  template: ResumeTemplate;
  full_name: string;
  headline: string;
  summary: string;
  email_display: string;
  phone: string;
  location: string;
  linkedin_url: string;
  github_url: string;
  website_url: string;
  portfolio_slug: string | null;
  show_education: boolean;
  show_experience: boolean;
  show_skills: boolean;
  show_projects: boolean;
  show_certificates: boolean;
  educations: ResumeEducationItem[];
  experiences: ResumeExperienceItem[];
  skills: string[];
  projects: ResumeProjectItem[];
  certificates: ResumeCertificateItem[];
  updated_at?: string;
}

function parseJsonArray<T>(raw: Json | undefined | null): T[] {
  return Array.isArray(raw) ? (raw as unknown as T[]) : [];
}

function parseStringArray(raw: Json | undefined | null): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((v): v is string => typeof v === "string").map((s) => s.trim()).filter(Boolean);
}

function esc(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const resumeService = {
  buildShareUrl(shareToken: string): string {
    const base =
      (import.meta.env.VITE_APP_URL as string | undefined)?.trim() ||
      (typeof window !== "undefined" ? window.location.origin : "");
    return `${base.replace(/\/$/, "")}/cv/${encodeURIComponent(shareToken)}`;
  },

  async getMyResumeBuilderData(userId: string, accountEmail: string | null): Promise<{
    saved: UserResumeRow | null;
    snapshot: ResumeSnapshot;
  }> {
    const client = getSupabaseClient();
    const [resumeRes, profileRes, portfolioRes, certsRes] = await Promise.all([
      client.from("user_resumes").select("*").eq("user_id", userId).maybeSingle(),
      client
        .from("profiles")
        .select("full_name, location, occupation, bio, educations, experiences, skills")
        .eq("id", userId)
        .maybeSingle(),
      client
        .from("portfolio_profiles")
        .select("id, public_slug, headline, professional_summary, contact_email, social_links, is_public")
        .eq("user_id", userId)
        .maybeSingle(),
      client
        .from("certificates")
        .select("*")
        .eq("user_id", userId)
        .order("issued_at", { ascending: false }),
    ]);

    if (resumeRes.error) throw resumeRes.error;
    if (profileRes.error) throw profileRes.error;

    const saved = (resumeRes.data as UserResumeRow | null) ?? null;
    const profile = profileRes.data;
    const portfolio = portfolioRes.data;

    let projects: ResumeProjectItem[] = [];
    if (portfolio?.id) {
      const { data: items } = await client
        .from("portfolio_items")
        .select("title, description, category, external_url, skills")
        .eq("portfolio_id", portfolio.id)
        .order("display_order", { ascending: true });
      projects = (items ?? []).map((it) => ({
        title: it.title,
        description: it.description,
        category: it.category,
        external_url: it.external_url,
        skills: parseStringArray(it.skills),
      }));
    }

    const activeCerts = (certsRes.data ?? []).filter((c) => c.status !== "revoked");
    const courseIds = Array.from(
      new Set(activeCerts.map((c) => c.course_id).filter((id): id is string => Boolean(id))),
    );
    const asmIds = Array.from(
      new Set(activeCerts.map((c) => c.assessment_id).filter((id): id is string => Boolean(id))),
    );

    const [crsRes, asmRes] = await Promise.all([
      courseIds.length > 0
        ? client.from("courses").select("id, title_id, title_en").in("id", courseIds)
        : Promise.resolve({ data: [] as Array<{ id: string; title_id: string; title_en: string }> }),
      asmIds.length > 0
        ? client.from("assessments").select("id, title_id, title_en").in("id", asmIds)
        : Promise.resolve({ data: [] as Array<{ id: string; title_id: string; title_en: string }> }),
    ]);

    const crsMap = new Map((crsRes.data ?? []).map((c) => [c.id, c]));
    const asmMap = new Map((asmRes.data ?? []).map((a) => [a.id, a]));

    const certificates: ResumeCertificateItem[] = activeCerts.map((c) => {
      const crs = c.course_id ? crsMap.get(c.course_id) : undefined;
      const asm = c.assessment_id ? asmMap.get(c.assessment_id) : undefined;
      return {
        certificate_number: c.certificate_number,
        verification_code: c.verification_code,
        issued_at: c.issued_at,
        score_percentage: c.score_percentage ?? null,
        title_id: crs?.title_id ?? asm?.title_id ?? "Sertifikat ECAS MyCareer",
        title_en: crs?.title_en ?? asm?.title_en ?? "ECAS MyCareer Certificate",
      };
    });

    const socialObj =
      portfolio?.social_links && typeof portfolio.social_links === "object" && !Array.isArray(portfolio.social_links)
        ? (portfolio.social_links as Record<string, Json | undefined>)
        : {};

    const portfolioSkills = parseStringArray(socialObj.skills);
    const profileSkills = parseStringArray(profile?.skills);
    const mergedSkills = Array.from(new Set([...profileSkills, ...portfolioSkills]));

    const snapshot: ResumeSnapshot = {
      share_token: saved?.share_token ?? "",
      is_shareable: saved?.is_shareable ?? true,
      template: saved?.template ?? "ats_classic",
      full_name: saved?.full_name_override || profile?.full_name || "Nama Lengkap",
      headline: saved?.headline || portfolio?.headline || profile?.occupation || "",
      summary: saved?.summary || portfolio?.professional_summary || profile?.bio || "",
      email_display: saved?.email_display || portfolio?.contact_email || accountEmail || "",
      phone: saved?.phone || "",
      location: saved?.location || profile?.location || "",
      linkedin_url:
        saved?.linkedin_url || (typeof socialObj.linkedin === "string" ? socialObj.linkedin : ""),
      github_url:
        saved?.github_url || (typeof socialObj.github === "string" ? socialObj.github : ""),
      website_url:
        saved?.website_url || (typeof socialObj.website === "string" ? socialObj.website : ""),
      portfolio_slug: portfolio?.is_public ? portfolio.public_slug : null,
      show_education: saved?.show_education ?? true,
      show_experience: saved?.show_experience ?? true,
      show_skills: saved?.show_skills ?? true,
      show_projects: saved?.show_projects ?? true,
      show_certificates: saved?.show_certificates ?? true,
      educations: parseJsonArray<ResumeEducationItem>(profile?.educations),
      experiences: parseJsonArray<ResumeExperienceItem>(profile?.experiences),
      skills: mergedSkills,
      projects,
      certificates,
      updated_at: saved?.updated_at,
    };

    return { saved, snapshot };
  },

  async saveMyResume(
    userId: string,
    payload: {
      template: ResumeTemplate;
      is_shareable: boolean;
      full_name_override: string;
      headline: string;
      summary: string;
      email_display: string;
      phone: string;
      location: string;
      linkedin_url: string;
      github_url: string;
      website_url: string;
      show_education: boolean;
      show_experience: boolean;
      show_skills: boolean;
      show_projects: boolean;
      show_certificates: boolean;
    },
  ): Promise<UserResumeRow> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("user_resumes")
      .upsert(
        {
          user_id: userId,
          template: payload.template,
          is_shareable: payload.is_shareable,
          full_name_override: payload.full_name_override.trim(),
          headline: payload.headline.trim(),
          summary: payload.summary.trim(),
          email_display: payload.email_display.trim(),
          phone: payload.phone.trim(),
          location: payload.location.trim(),
          linkedin_url: payload.linkedin_url.trim(),
          github_url: payload.github_url.trim(),
          website_url: payload.website_url.trim(),
          show_education: payload.show_education,
          show_experience: payload.show_experience,
          show_skills: payload.show_skills,
          show_projects: payload.show_projects,
          show_certificates: payload.show_certificates,
        },
        { onConflict: "user_id" },
      )
      .select("*")
      .single();
    if (error) throw error;
    return data as UserResumeRow;
  },

  async getSharedResume(shareToken: string): Promise<ResumeSnapshot | null> {
    const client = getSupabaseClient();
    const { data, error } = await client.rpc("get_shared_resume", {
      _share_token: shareToken.trim(),
    });
    if (error) throw error;
    if (!data || typeof data !== "object") return null;
    const raw = data as Record<string, Json>;
    return {
      share_token: String(raw.share_token ?? shareToken),
      is_shareable: true,
      template:
        raw.template === "modern_executive" || raw.template === "tech_clean"
          ? raw.template
          : "ats_classic",
      full_name: String(raw.full_name ?? "Kandidat"),
      headline: String(raw.headline ?? ""),
      summary: String(raw.summary ?? ""),
      email_display: String(raw.email_display ?? ""),
      phone: String(raw.phone ?? ""),
      location: String(raw.location ?? ""),
      linkedin_url: String(raw.linkedin_url ?? ""),
      github_url: String(raw.github_url ?? ""),
      website_url: String(raw.website_url ?? ""),
      portfolio_slug: raw.portfolio_slug ? String(raw.portfolio_slug) : null,
      show_education: Boolean(raw.show_education ?? true),
      show_experience: Boolean(raw.show_experience ?? true),
      show_skills: Boolean(raw.show_skills ?? true),
      show_projects: Boolean(raw.show_projects ?? true),
      show_certificates: Boolean(raw.show_certificates ?? true),
      educations: parseJsonArray<ResumeEducationItem>(raw.educations),
      experiences: parseJsonArray<ResumeExperienceItem>(raw.experiences),
      skills: parseStringArray(raw.skills),
      projects: parseJsonArray<ResumeProjectItem>(raw.projects),
      certificates: parseJsonArray<ResumeCertificateItem>(raw.certificates),
      updated_at: raw.updated_at ? String(raw.updated_at) : undefined,
    };
  },

  printAtsPdf(resume: ResumeSnapshot, isId: boolean): void {
    const accent =
      resume.template === "modern_executive"
        ? "#152C4A"
        : resume.template === "tech_clean"
          ? "#0D9488"
          : "#111827";
    const contacts = [
      resume.location,
      resume.email_display,
      resume.phone,
      resume.linkedin_url,
      resume.github_url,
      resume.website_url,
    ].filter(Boolean);

    const win = window.open("", "_blank", "width=900,height=1100");
    if (!win) return;

    win.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>CV — ${esc(resume.full_name)}</title>
<style>
  @page { size: A4 portrait; margin: 14mm 16mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: ${resume.template === "ats_classic" ? "Georgia, 'Times New Roman', serif" : "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"};
    color: #0f172a;
    font-size: 10.5pt;
    line-height: 1.48;
    background: #fff;
  }
  header { border-bottom: 2px solid ${accent}; padding-bottom: 10px; margin-bottom: 14px; }
  h1 { font-size: 20pt; font-weight: 800; color: ${accent}; letter-spacing: 0.3px; }
  .headline { font-size: 11pt; font-weight: 600; color: #334155; margin-top: 2px; }
  .contacts { font-size: 9pt; color: #475569; margin-top: 6px; }
  section { margin-bottom: 14px; page-break-inside: avoid; }
  h2 {
    font-size: 10.5pt; font-weight: 800; text-transform: uppercase;
    letter-spacing: 1px; color: ${accent};
    border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin-bottom: 8px;
  }
  .item { margin-bottom: 8px; }
  .item-row { display: flex; justify-content: space-between; gap: 12px; }
  .item-title { font-weight: 700; color: #0f172a; }
  .item-meta { font-size: 9.5pt; color: #475569; }
  .item-desc { font-size: 9.8pt; color: #334155; margin-top: 2px; white-space: pre-line; }
  .skills { font-size: 10pt; color: #1e293b; }
  footer { margin-top: 18px; border-top: 1px solid #e2e8f0; padding-top: 6px; font-size: 8pt; color: #64748b; text-align: center; }
</style>
</head>
<body>
  <header>
    <h1>${esc(resume.full_name)}</h1>
    ${resume.headline ? `<div class="headline">${esc(resume.headline)}</div>` : ""}
    ${contacts.length ? `<div class="contacts">${contacts.map(esc).join("  •  ")}</div>` : ""}
  </header>

  ${resume.summary ? `<section><h2>${isId ? "Ringkasan Profesional" : "Professional Summary"}</h2><p class="item-desc">${esc(resume.summary)}</p></section>` : ""}

  ${resume.show_experience && resume.experiences.length ? `<section><h2>${isId ? "Pengalaman Kerja" : "Work Experience"}</h2>${resume.experiences.map((ex) => `<div class="item"><div class="item-row"><span class="item-title">${esc(ex.title)} — ${esc(ex.company)}</span><span class="item-meta">${esc(ex.period)}</span></div>${ex.description ? `<p class="item-desc">${esc(ex.description)}</p>` : ""}</div>`).join("")}</section>` : ""}

  ${resume.show_education && resume.educations.length ? `<section><h2>${isId ? "Pendidikan" : "Education"}</h2>${resume.educations.map((ed) => `<div class="item"><div class="item-row"><span class="item-title">${esc(ed.school)}</span><span class="item-meta">${esc(ed.year)}</span></div><div class="item-meta">${esc(ed.degree)}${ed.field ? ` — ${esc(ed.field)}` : ""}</div></div>`).join("")}</section>` : ""}

  ${resume.show_skills && resume.skills.length ? `<section><h2>${isId ? "Keterampilan Utama" : "Core Skills"}</h2><p class="skills">${resume.skills.map(esc).join(" • ")}</p></section>` : ""}

  ${resume.show_projects && resume.projects.length ? `<section><h2>${isId ? "Proyek & Portofolio" : "Projects & Portfolio"}</h2>${resume.projects.map((pr) => `<div class="item"><div class="item-row"><span class="item-title">${esc(pr.title)}</span><span class="item-meta">${esc(pr.category)}</span></div>${pr.description ? `<p class="item-desc">${esc(pr.description)}</p>` : ""}</div>`).join("")}</section>` : ""}

  ${resume.show_certificates && resume.certificates.length ? `<section><h2>${isId ? "Sertifikat Terverifikasi" : "Verified Certificates"}</h2>${resume.certificates.map((c) => `<div class="item"><div class="item-row"><span class="item-title">${esc(isId ? c.title_id : c.title_en)}${c.score_percentage != null ? ` (${Math.round(Number(c.score_percentage))}%)` : ""}</span><span class="item-meta">${esc(c.certificate_number)}</span></div><div class="item-meta">ECAS MyCareer · Verify: ${esc(c.verification_code)}</div></div>`).join("")}</section>` : ""}

  <footer>Generated via ECAS MyCareer ATS CV Builder</footer>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`);
    win.document.close();
  },
};
