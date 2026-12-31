import { getSupabaseClient } from "@/integrations/supabase/client";
import { rewardService } from "@/services/reward.service";
import type { Database } from "@/integrations/supabase/types";
import type { Json } from "@/types/database";

export type PortfolioProfileRow = Database["public"]["Tables"]["portfolio_profiles"]["Row"];
export type PortfolioItemRow = Database["public"]["Tables"]["portfolio_items"]["Row"];
export type PublicPortfolioViewRow = Database["public"]["Views"]["public_portfolios"]["Row"];
export type PublicPortfolioItemViewRow = Database["public"]["Views"]["public_portfolio_items"]["Row"];
export type CertificateRow = Database["public"]["Tables"]["certificates"]["Row"];

export type PortfolioTemplate = "modern" | "developer" | "designer" | "business";

export interface PortfolioSocialLinks {
  website: string;
  github: string;
  linkedin: string;
  instagram: string;
  skills: string[];
  template: PortfolioTemplate;
}

export interface CertificateWithCourse extends CertificateRow {
  course_title_id: string;
  course_title_en: string;
}

export interface MyPortfolioData {
  owner: {
    full_name: string;
    username: string | null;
    avatar_url: string | null;
    location: string | null;
  };
  portfolio: PortfolioProfileRow | null;
  social: PortfolioSocialLinks;
  items: PortfolioItemRow[];
  certificates: CertificateWithCourse[];
}

export interface PublicPortfolioCertificate {
  id: string;
  certificate_number: string;
  verification_code: string;
  issued_at: string;
  score_percentage: number | null;
  source_type?: "assessment" | "course";
  title_id: string;
  title_en: string;
}

export interface PublicPortfolioData {
  profile: PublicPortfolioViewRow;
  social: PortfolioSocialLinks;
  items: PublicPortfolioItemViewRow[];
  certificates: PublicPortfolioCertificate[];
}

export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;
const MAX_PORTFOLIO_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function parseStringArray(raw: Json | undefined): string[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((v): v is string => typeof v === "string")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function parseSocialLinks(raw: Json | undefined): PortfolioSocialLinks {
  const defaults: PortfolioSocialLinks = {
    website: "",
    github: "",
    linkedin: "",
    instagram: "",
    skills: [],
    template: "modern",
  };

  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return defaults;
  }

  const obj = raw as Record<string, Json | undefined>;
  const templateVal = obj.template;
  const template: PortfolioTemplate =
    templateVal === "developer" || templateVal === "designer" || templateVal === "business"
      ? templateVal
      : "modern";

  return {
    website: typeof obj.website === "string" ? obj.website : "",
    github: typeof obj.github === "string" ? obj.github : "",
    linkedin: typeof obj.linkedin === "string" ? obj.linkedin : "",
    instagram: typeof obj.instagram === "string" ? obj.instagram : "",
    skills: parseStringArray(obj.skills),
    template,
  };
}

export const portfolioService = {
  async getMyPortfolio(userId: string): Promise<MyPortfolioData> {
    const supabase = getSupabaseClient();

    const [profileRes, portfolioRes, certsRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, username, avatar_url, location")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("portfolio_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("certificates")
        .select("*")
        .eq("user_id", userId)
        .order("issued_at", { ascending: false }),
    ]);

    if (profileRes.error) throw profileRes.error;
    if (portfolioRes.error) throw portfolioRes.error;
    if (certsRes.error) throw certsRes.error;

    const portfolio = (portfolioRes.data as PortfolioProfileRow | null) ?? null;

    let items: PortfolioItemRow[] = [];
    if (portfolio) {
      const { data: itemsData, error: itemsErr } = await supabase
        .from("portfolio_items")
        .select("*")
        .eq("portfolio_id", portfolio.id)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (itemsErr) throw itemsErr;
      items = (itemsData ?? []) as PortfolioItemRow[];
    }

    const rawCerts = (certsRes.data ?? []) as CertificateRow[];
    let certificates: CertificateWithCourse[] = [];
    if (rawCerts.length > 0) {
      const assessmentIds = Array.from(
        new Set(rawCerts.map((c) => c.assessment_id).filter((id): id is string => Boolean(id))),
      );
      const courseIds = Array.from(
        new Set(rawCerts.map((c) => c.course_id).filter((id): id is string => Boolean(id))),
      );
      const [asmRes, crsRes] = await Promise.all([
        assessmentIds.length > 0
          ? supabase.from("assessments").select("id, title_id, title_en").in("id", assessmentIds)
          : Promise.resolve({ data: [] as Array<{ id: string; title_id: string; title_en: string }> }),
        courseIds.length > 0
          ? supabase.from("courses").select("id, title_id, title_en").in("id", courseIds)
          : Promise.resolve({ data: [] as Array<{ id: string; title_id: string; title_en: string }> }),
      ]);
      const asmMap = new Map(
        (asmRes.data ?? []).map((a) => [a.id, { title_id: a.title_id, title_en: a.title_en }]),
      );
      const courseMap = new Map(
        (crsRes.data ?? []).map((c) => [c.id, { title_id: c.title_id, title_en: c.title_en }]),
      );
      certificates = rawCerts.map((cert) => {
        const fromAsm = cert.assessment_id ? asmMap.get(cert.assessment_id) : undefined;
        const fromCrs = cert.course_id ? courseMap.get(cert.course_id) : undefined;
        return {
          ...cert,
          course_title_id: fromAsm?.title_id ?? fromCrs?.title_id ?? "Asesmen MyCareer Journey",
          course_title_en: fromAsm?.title_en ?? fromCrs?.title_en ?? "MyCareer Journey Assessment",
        };
      });
    }

    return {
      owner: {
        full_name: profileRes.data?.full_name || "Pengguna",
        username: profileRes.data?.username ?? null,
        avatar_url: profileRes.data?.avatar_url ?? null,
        location: profileRes.data?.location ?? null,
      },
      portfolio,
      social: parseSocialLinks(portfolio?.social_links),
      items,
      certificates,
    };
  },

  async upsertPortfolioProfile(
    userId: string,
    payload: {
      headline: string;
      professional_summary: string;
      public_slug: string | null;
      is_public: boolean;
      open_to_work?: boolean;
      contact_email: string | null;
      social_links: PortfolioSocialLinks;
    },
  ): Promise<PortfolioProfileRow> {
    const supabase = getSupabaseClient();
    const normalizedSlug = payload.public_slug?.trim().toLowerCase() || null;

    const { data, error } = await supabase
      .from("portfolio_profiles")
      .upsert(
        {
          user_id: userId,
          headline: payload.headline.trim(),
          professional_summary: payload.professional_summary.trim(),
          public_slug: normalizedSlug,
          is_public: payload.is_public,
          open_to_work: payload.is_public ? Boolean(payload.open_to_work) : false,
          contact_email: payload.contact_email?.trim() || null,
          social_links: payload.social_links as unknown as Json,
        },
        { onConflict: "user_id" },
      )
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505" || error.message.toLowerCase().includes("duplicate")) {
        throw new Error("SLUG_TAKEN");
      }
      throw error;
    }

    return data as PortfolioProfileRow;
  },

  async ensurePortfolioProfile(userId: string): Promise<PortfolioProfileRow> {
    const supabase = getSupabaseClient();
    const { data: existing, error: fetchErr } = await supabase
      .from("portfolio_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchErr) throw fetchErr;
    if (existing) return existing as PortfolioProfileRow;

    const { data: created, error: createErr } = await supabase
      .from("portfolio_profiles")
      .insert({
        user_id: userId,
        headline: "",
        professional_summary: "",
        is_public: false,
      })
      .select("*")
      .single();

    if (createErr) throw createErr;
    return created as PortfolioProfileRow;
  },

  async createPortfolioItem(
    userId: string,
    payload: {
      title: string;
      description: string;
      category: string;
      image_url: string | null;
      external_url: string | null;
      skills: string[];
      is_public: boolean;
    },
  ): Promise<PortfolioItemRow> {
    const supabase = getSupabaseClient();
    const portfolio = await this.ensurePortfolioProfile(userId);

    const { count, error: countErr } = await supabase
      .from("portfolio_items")
      .select("id", { count: "exact", head: true })
      .eq("portfolio_id", portfolio.id);

    if (countErr) throw countErr;

    const { data, error } = await supabase
      .from("portfolio_items")
      .insert({
        portfolio_id: portfolio.id,
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category.trim() || "general",
        image_url: payload.image_url || null,
        external_url: payload.external_url?.trim() || null,
        skills: payload.skills as unknown as Json,
        display_order: (count ?? 0) + 1,
        is_public: payload.is_public,
      })
      .select("*")
      .single();

    if (error) throw error;
    if (payload.is_public) {
      await rewardService.tryClaimVerifiedXp("portfolio_approved", data.id);
    }
    return data as PortfolioItemRow;
  },

  async updatePortfolioItem(
    itemId: string,
    payload: {
      title: string;
      description: string;
      category: string;
      image_url: string | null;
      external_url: string | null;
      skills: string[];
      is_public: boolean;
    },
  ): Promise<PortfolioItemRow> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("portfolio_items")
      .update({
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category.trim() || "general",
        image_url: payload.image_url || null,
        external_url: payload.external_url?.trim() || null,
        skills: payload.skills as unknown as Json,
        is_public: payload.is_public,
      })
      .eq("id", itemId)
      .select("*")
      .single();

    if (error) throw error;
    return data as PortfolioItemRow;
  },

  async deletePortfolioItem(itemId: string): Promise<void> {
    const supabase = getSupabaseClient();
    const { error } = await supabase.from("portfolio_items").delete().eq("id", itemId);
    if (error) throw error;
  },

  async uploadPortfolioImage(userId: string, file: File): Promise<string> {
    if (!ALLOWED_IMAGE_MIMES.has(file.type)) {
      throw new Error("INVALID_IMAGE_TYPE");
    }
    if (file.size > MAX_PORTFOLIO_IMAGE_BYTES) {
      throw new Error("IMAGE_TOO_LARGE");
    }

    const supabase = getSupabaseClient();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
    const objectPath = `${userId}/portfolio/${Date.now()}_${safeName}`;

    const { error } = await supabase.storage
      .from("portfolio-assets")
      .upload(objectPath, file, { contentType: file.type, upsert: false });

    if (error) throw error;

    const { data } = supabase.storage.from("portfolio-assets").getPublicUrl(objectPath);
    return data.publicUrl;
  },

  /**
   * Public visitor query: reads ONLY the privacy-safe PostgreSQL views
   * `public.public_portfolios` and `public.public_portfolio_items`.
   * Never exposes user_id, private emails, or non-public items.
   */
  async getPublicPortfolioBySlug(slug: string): Promise<PublicPortfolioData | null> {
    const supabase = getSupabaseClient();
    const normalizedSlug = slug.trim().toLowerCase();
    if (!normalizedSlug) return null;

    const { data: profileData, error: profileErr } = await supabase
      .from("public_portfolios")
      .select("*")
      .ilike("public_slug", normalizedSlug)
      .maybeSingle();

    if (profileErr) throw profileErr;
    if (!profileData) return null;

    const profile = profileData as PublicPortfolioViewRow;

    const [itemsRes, certsRes] = await Promise.all([
      supabase
        .from("public_portfolio_items")
        .select("*")
        .eq("portfolio_id", profile.portfolio_id)
        .order("display_order", { ascending: true }),
      supabase.rpc("get_public_portfolio_certificates", { _slug: normalizedSlug }),
    ]);

    if (itemsRes.error) throw itemsRes.error;

    const certificates = Array.isArray(certsRes.data)
      ? (certsRes.data as unknown as PublicPortfolioCertificate[])
      : [];

    return {
      profile,
      social: parseSocialLinks(profile.social_links),
      items: (itemsRes.data ?? []) as PublicPortfolioItemViewRow[],
      certificates,
    };
  },
};
