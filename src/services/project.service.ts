import { getSupabaseClient } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/types/database";

export type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
export type ProjectSubmissionRow = Database["public"]["Tables"]["project_submissions"]["Row"];

export interface UploadedSubmissionFile {
  path: string;
  name: string;
  size: number;
  mime_type: string;
}

export interface ProjectCatalogItem extends ProjectRow {
  instructionsList: string[];
  latestSubmission: ProjectSubmissionRow | null;
  submissionCount: number;
}

export interface ProjectDetailData {
  project: ProjectRow;
  instructionsList: string[];
  submissions: ProjectSubmissionRow[];
  latestSubmission: ProjectSubmissionRow | null;
}

export const MAX_SUBMISSION_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/zip",
  "application/x-zip-compressed",
]);

export function parseInstructions(raw: Json): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

export function parseSubmissionFiles(raw: Json): UploadedSubmissionFile[] {
  if (!Array.isArray(raw)) return [];
  const results: UploadedSubmissionFile[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim().length > 0) {
      const segments = item.split("/");
      results.push({
        path: item,
        name: segments[segments.length - 1] || item,
        size: 0,
        mime_type: "application/octet-stream",
      });
    } else if (item && typeof item === "object" && !Array.isArray(item)) {
      const obj = item as Record<string, Json | undefined>;
      const path = typeof obj.path === "string" ? obj.path : "";
      if (!path) continue;
      results.push({
        path,
        name: typeof obj.name === "string" ? obj.name : path.split("/").pop() || path,
        size: typeof obj.size === "number" ? obj.size : 0,
        mime_type: typeof obj.mime_type === "string" ? obj.mime_type : "application/octet-stream",
      });
    }
  }
  return results;
}

export function validateSubmissionFile(file: File): {
  valid: boolean;
  errorCode?: "type" | "size";
  normalizedMime?: string;
} {
  const lowerName = file.name.toLowerCase();
  const isZipByExt = lowerName.endsWith(".zip");
  const isPdfByExt = lowerName.endsWith(".pdf");

  let normalizedMime = file.type;
  if (normalizedMime === "application/x-zip-compressed" || (!normalizedMime && isZipByExt)) {
    normalizedMime = "application/zip";
  } else if (!normalizedMime && isPdfByExt) {
    normalizedMime = "application/pdf";
  }

  if (!ALLOWED_MIME_TYPES.has(file.type) && !ALLOWED_MIME_TYPES.has(normalizedMime)) {
    return { valid: false, errorCode: "type" };
  }
  if (file.size > MAX_SUBMISSION_FILE_BYTES) {
    return { valid: false, errorCode: "size" };
  }
  return { valid: true, normalizedMime };
}

export const projectService = {
  async listProjectsWithSubmissions(userId: string): Promise<ProjectCatalogItem[]> {
    const supabase = getSupabaseClient();
    const [projectsRes, submissionsRes] = await Promise.all([
      supabase
        .from("projects")
        .select("*")
        .eq("is_published", true)
        .order("created_at", { ascending: true }),
      supabase
        .from("project_submissions")
        .select("*")
        .eq("user_id", userId)
        .order("submitted_at", { ascending: false }),
    ]);

    if (projectsRes.error) throw projectsRes.error;
    if (submissionsRes.error) throw submissionsRes.error;

    const projects = (projectsRes.data ?? []) as ProjectRow[];
    const submissions = (submissionsRes.data ?? []) as ProjectSubmissionRow[];

    const byProject = new Map<string, ProjectSubmissionRow[]>();
    for (const sub of submissions) {
      const list = byProject.get(sub.project_id) ?? [];
      list.push(sub);
      byProject.set(sub.project_id, list);
    }

    return projects.map((project) => {
      const subs = byProject.get(project.id) ?? [];
      return {
        ...project,
        instructionsList: parseInstructions(project.instructions),
        latestSubmission: subs[0] ?? null,
        submissionCount: subs.length,
      };
    });
  },

  async getProjectDetail(projectId: string, userId: string): Promise<ProjectDetailData | null> {
    const supabase = getSupabaseClient();
    const [projectRes, submissionsRes] = await Promise.all([
      supabase.from("projects").select("*").eq("id", projectId).maybeSingle(),
      supabase
        .from("project_submissions")
        .select("*")
        .eq("project_id", projectId)
        .eq("user_id", userId)
        .order("submitted_at", { ascending: false }),
    ]);

    if (projectRes.error) throw projectRes.error;
    if (submissionsRes.error) throw submissionsRes.error;
    if (!projectRes.data) return null;

    const project = projectRes.data as ProjectRow;
    const submissions = (submissionsRes.data ?? []) as ProjectSubmissionRow[];

    return {
      project,
      instructionsList: parseInstructions(project.instructions),
      submissions,
      latestSubmission: submissions[0] ?? null,
    };
  },

  async uploadSubmissionFile(
    userId: string,
    projectId: string,
    file: File,
  ): Promise<UploadedSubmissionFile> {
    const check = validateSubmissionFile(file);
    if (!check.valid || !check.normalizedMime) {
      throw new Error(check.errorCode === "size" ? "FILE_TOO_LARGE" : "INVALID_FILE_TYPE");
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
    const objectPath = `${userId}/${projectId}/${Date.now()}_${safeName}`;
    const supabase = getSupabaseClient();

    const { error } = await supabase.storage
      .from("project-submissions")
      .upload(objectPath, file, {
        contentType: check.normalizedMime,
        upsert: false,
      });

    if (error) throw error;

    return {
      path: objectPath,
      name: file.name,
      size: file.size,
      mime_type: check.normalizedMime,
    };
  },

  async createSignedFileUrl(objectPath: string): Promise<string> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage
      .from("project-submissions")
      .createSignedUrl(objectPath, 300);

    if (error) throw error;
    if (!data?.signedUrl) throw new Error("Signed URL could not be generated.");
    return data.signedUrl;
  },

  async submitProject(params: {
    userId: string;
    projectId: string;
    submissionText: string;
    externalUrl: string | null;
    files: UploadedSubmissionFile[];
  }): Promise<ProjectSubmissionRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("project_submissions")
      .insert({
        user_id: params.userId,
        project_id: params.projectId,
        submission_text: params.submissionText.trim(),
        external_url: params.externalUrl?.trim() || null,
        file_urls: params.files as unknown as Json,
        status: "submitted",
        score: null,
      })
      .select("*")
      .single();

    if (error) throw error;
    return data as ProjectSubmissionRow;
  },

  async updateEditableSubmission(params: {
    submissionId: string;
    userId: string;
    submissionText: string;
    externalUrl: string | null;
    files: UploadedSubmissionFile[];
  }): Promise<ProjectSubmissionRow> {
    const supabase = getSupabaseClient();
    // Only updates owner-editable columns; score/feedback/reviewed_at are untouched
    const { data, error } = await supabase
      .from("project_submissions")
      .update({
        submission_text: params.submissionText.trim(),
        external_url: params.externalUrl?.trim() || null,
        file_urls: params.files as unknown as Json,
        status: "submitted",
      })
      .eq("id", params.submissionId)
      .eq("user_id", params.userId)
      .select("*")
      .single();

    if (error) throw error;
    return data as ProjectSubmissionRow;
  },

  async addApprovedSubmissionToPortfolio(params: {
    userId: string;
    project: ProjectRow;
    submission: ProjectSubmissionRow;
    lang: "id" | "en";
  }): Promise<string> {
    if (params.submission.status !== "approved") {
      throw new Error("Only approved submissions can be added to your portfolio.");
    }
    const supabase = getSupabaseClient();

    // Ensure user has a portfolio_profiles record (private by default)
    let { data: portfolio, error: portErr } = await supabase
      .from("portfolio_profiles")
      .select("id")
      .eq("user_id", params.userId)
      .maybeSingle();

    if (portErr) throw portErr;

    if (!portfolio) {
      const { data: created, error: createErr } = await supabase
        .from("portfolio_profiles")
        .insert({
          user_id: params.userId,
          headline: "",
          professional_summary: "",
          is_public: false,
        })
        .select("id")
        .single();
      if (createErr) throw createErr;
      portfolio = created;
    }

    const { count, error: countErr } = await supabase
      .from("portfolio_items")
      .select("id", { count: "exact", head: true })
      .eq("portfolio_id", portfolio.id);
    if (countErr) throw countErr;

    const rawTitle = params.lang === "id" ? params.project.title_id : params.project.title_en;
    const simTag = params.lang === "id" ? "[Simulasi] " : "[Simulation] ";
    const itemTitle =
      params.project.project_type === "simulation" &&
      !rawTitle.toLowerCase().includes("simula")
        ? `${simTag}${rawTitle}`
        : rawTitle;

    const { data: item, error: itemErr } = await supabase
      .from("portfolio_items")
      .insert({
        portfolio_id: portfolio.id,
        title: itemTitle,
        description: params.submission.submission_text,
        category: params.project.category,
        external_url: params.submission.external_url,
        skills: [params.project.category, params.project.difficulty, params.project.project_type],
        display_order: (count ?? 0) + 1,
        is_public: true,
      })
      .select("id")
      .single();

    if (itemErr) throw itemErr;
    return item.id;
  },
};
