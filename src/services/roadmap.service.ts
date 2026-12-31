import { getSupabaseClient } from "@/integrations/supabase/client";
import { rewardService } from "@/services/reward.service";
import type { CareerPathRecord, MilestoneStatus, RoadmapMilestoneRecord } from "@/types/career";

export interface UserRoadmapWithMilestones {
  id: string;
  user_id: string;
  career_path_id: string | null;
  title: string;
  status: string;
  created_at: string;
  updated_at: string;
  milestones: RoadmapMilestoneRecord[];
}

function buildDefaultMilestones(trackTitleId: string, trackTitleEn: string) {
  return [
    {
      level: 0,
      display_order: 1,
      title_id: "Level 0: Kenali Diri Sendiri",
      title_en: "Level 0: Discover Yourself",
      description_id: "Lengkapi profil, tujuan karier, dan refleksi awal Anda di MyCareer Journey.",
      description_en: "Complete your profile, baseline goals, and self-reflection on MyCareer Journey.",
      status: "completed" as MilestoneStatus,
    },
    {
      level: 1,
      display_order: 2,
      title_id: "Level 1: Pahami Potensi Anda",
      title_en: "Level 1: Understand Your Potential",
      description_id: "Selesaikan minimal 2 asesmen pribadi untuk memetakan kekuatan dan area pengembangan.",
      description_en: "Complete at least 2 personal assessments to map strengths and growth areas.",
      status: "in_progress" as MilestoneStatus,
    },
    {
      level: 2,
      display_order: 3,
      title_id: `Level 2: Bangun Keterampilan Dasar (${trackTitleId})`,
      title_en: `Level 2: Build Basic Skills (${trackTitleEn})`,
      description_id: "Pelajari kursus pengantar dan fondasi literasi digital di Pusat Belajar.",
      description_en: "Complete foundational digital literacy and beginner courses in the Learning Center.",
      status: "not_started" as MilestoneStatus,
    },
    {
      level: 3,
      display_order: 4,
      title_id: `Level 3: Kembangkan Keahlian Profesional (${trackTitleId})`,
      title_en: `Level 3: Develop Professional Skills (${trackTitleEn})`,
      description_id: "Selesaikan modul inti spesialisasi dan capai progres 100% pada minimal 2 kursus.",
      description_en: "Finish core specialization modules and reach 100% progress across at least 2 courses.",
      status: "not_started" as MilestoneStatus,
    },
    {
      level: 4,
      display_order: 5,
      title_id: "Level 4: Selesaikan Proyek Praktik",
      title_en: "Level 4: Complete Practical Projects",
      description_id: "Kumpulkan minimal 2 proyek simulasi di Lab Praktik dan terapkan masukan peninjau.",
      description_en: "Submit at least 2 Practice Lab simulation projects and iterate from reviewer feedback.",
      status: "not_started" as MilestoneStatus,
    },
    {
      level: 5,
      display_order: 6,
      title_id: "Level 5: Bangun Portofolio Anda",
      title_en: "Level 5: Build Your Portfolio",
      description_id: "Tambahkan proyek yang disetujui, atur visibilitas publik, dan publikasikan tautan portofolio.",
      description_en: "Feature approved projects, configure privacy settings, and publish your portfolio URL.",
      status: "not_started" as MilestoneStatus,
    },
    {
      level: 6,
      display_order: 7,
      title_id: "Level 6: Siapkan Diri untuk Peluang Karier",
      title_en: "Level 6: Prepare for Career Opportunities",
      description_id: "Susun CV 1 halaman yang rapi dan latih jawaban wawancara STAR di Pusat Karier.",
      description_en: "Prepare a clean 1-page CV and practice STAR interview stories in the Career Center.",
      status: "not_started" as MilestoneStatus,
    },
    {
      level: 7,
      display_order: 8,
      title_id: "Level 7: Lamar Pekerjaan atau Mulai Freelance",
      title_en: "Level 7: Apply for Jobs or Freelance Work",
      description_id: "Bagikan portofolio publik Anda secara konsisten ke peluang kerja, magang, atau klien pertama.",
      description_en: "Share your public portfolio consistently for entry-level roles, internships, or starter freelance briefs.",
      status: "not_started" as MilestoneStatus,
    },
  ];
}

export const roadmapService = {
  async listCareerPaths(): Promise<CareerPathRecord[]> {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("career_paths")
      .select("*")
      .eq("is_published", true)
      .order("title_id", { ascending: true });
    if (error) throw error;

    return (data ?? []).map((row) => ({
      ...row,
      skill_requirements: Array.isArray(row.skill_requirements)
        ? row.skill_requirements.filter((s): s is string => typeof s === "string")
        : [],
    }));
  },

  async getActiveRoadmap(userId: string): Promise<UserRoadmapWithMilestones | null> {
    const client = getSupabaseClient();
    const { data: roadmap, error } = await client
      .from("user_roadmaps")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    if (!roadmap) return null;

    const { data: milestones, error: mErr } = await client
      .from("roadmap_milestones")
      .select("*")
      .eq("roadmap_id", roadmap.id)
      .order("level", { ascending: true })
      .order("display_order", { ascending: true });
    if (mErr) throw mErr;

    return {
      ...roadmap,
      milestones: (milestones ?? []) as RoadmapMilestoneRecord[],
    };
  },

  async createRoadmapForPath(
    userId: string,
    careerPath: CareerPathRecord
  ): Promise<UserRoadmapWithMilestones> {
    const client = getSupabaseClient();

    // Archive previous active roadmaps (preserving history, non-destructive)
    await client
      .from("user_roadmaps")
      .update({ status: "archived" })
      .eq("user_id", userId)
      .eq("status", "active");

    const { data: roadmap, error: rErr } = await client
      .from("user_roadmaps")
      .insert({
        user_id: userId,
        career_path_id: careerPath.id,
        title: `${careerPath.title_id} / ${careerPath.title_en}`,
        status: "active",
      })
      .select("*")
      .single();
    if (rErr) throw rErr;

    // Prefer Admin-managed roadmap_template_stages from Supabase if configured for this career path
    const { data: adminStages } = await client
      .from("roadmap_template_stages")
      .select("*")
      .eq("career_path_id", careerPath.id)
      .order("level", { ascending: true })
      .order("display_order", { ascending: true });

    const templates =
      adminStages && adminStages.length > 0
        ? adminStages.map((s, idx) => ({
            level: s.level,
            display_order: s.display_order,
            title_id: s.title_id,
            title_en: s.title_en,
            description_id: s.description_id,
            description_en: s.description_en,
            status: (idx === 0 ? "in_progress" : "not_started") as MilestoneStatus,
          }))
        : buildDefaultMilestones(careerPath.title_id, careerPath.title_en);
    const { data: milestones, error: mErr } = await client
      .from("roadmap_milestones")
      .insert(
        templates.map((t) => ({
          roadmap_id: roadmap.id,
          title_id: t.title_id,
          title_en: t.title_en,
          description_id: t.description_id,
          description_en: t.description_en,
          level: t.level,
          display_order: t.display_order,
          status: t.status,
          completed_at: t.status === "completed" ? new Date().toISOString() : null,
        }))
      )
      .select("*");
    if (mErr) throw mErr;

    return {
      ...roadmap,
      milestones: ((milestones ?? []) as RoadmapMilestoneRecord[]).sort(
        (a, b) => a.level - b.level
      ),
    };
  },

  async updateMilestoneStatus(milestoneId: string, status: MilestoneStatus) {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from("roadmap_milestones")
      .update({
        status,
        completed_at: status === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", milestoneId)
      .select("*")
      .single();
    if (error) throw error;
    if (status === "completed") {
      await rewardService.tryClaimVerifiedXp("roadmap_milestone", milestoneId);
    }
    return data as RoadmapMilestoneRecord;
  },
};
