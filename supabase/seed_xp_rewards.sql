-- ============================================================================
-- MyCareer Journey — Idempotent Seed: Initial XP Rules, Exchange Rate & Reward Settings
-- Safe to re-run (ON CONFLICT DO NOTHING) — preserves any admin customizations.
-- ============================================================================

-- 1. Global Reward Settings (Manual Payout Mode by default until payment provider configured)
INSERT INTO public.reward_settings (
  setting_key, min_exchange_xp, min_withdrawal_amount,
  max_daily_withdrawal, max_monthly_withdrawal, admin_fee,
  estimated_payout_days, payout_mode, require_exchange_approval
)
VALUES (
  'global', 5000, 25000.00,
  1000000.00, 5000000.00, 2500.00,
  '1-3 hari kerja / 1-3 business days', 'manual', FALSE
)
ON CONFLICT (setting_key) DO NOTHING;

-- 2. Initial Active Exchange Rate: 1.000 XP = Rp 10.000
INSERT INTO public.reward_exchange_rates (id, xp_amount, rupiah_amount, effective_from, is_active)
VALUES (
  '99999999-9999-4999-8999-999999999901',
  1000,
  10000.00,
  NOW() - INTERVAL '1 minute',
  TRUE
)
ON CONFLICT (id) DO NOTHING;

-- 3. 12 Configurable Initial XP Activity Rules (grouped into 7 XP Center categories)
INSERT INTO public.xp_rules (
  activity_code, category, activity_name, activity_name_en,
  description, description_en, xp_amount, max_awards, frequency, requires_approval, action_route, is_active
)
VALUES
  (
    'profile_complete', 'personal_development',
    'Melengkapi Profil 100%', 'Complete Profile 100%',
    'Isi nama lengkap, pendidikan, pekerjaan, lokasi, tujuan karier, dan minimal 1 minat.',
    'Fill full name, education, occupation, location, career goal, and at least 1 interest.',
    100, 1, 'once', FALSE, '/dashboard/profile', TRUE
  ),
  (
    'assessment_complete', 'personal_development',
    'Menyelesaikan Asesmen Pribadi', 'Complete Personal Assessment',
    'Selesaikan asesmen kepribadian, minat, bakat, atau literasi digital secara lengkap.',
    'Complete any personality, interest, talent, or digital literacy assessment.',
    50, NULL, 'per_entity', FALSE, '/dashboard/assessment', TRUE
  ),
  (
    'roadmap_milestone', 'career_preparation',
    'Menyelesaikan Satu Milestone Roadmap', 'Complete a Roadmap Milestone',
    'Tandai satu tahap milestone pada Roadmap Karier 8 Level Anda sebagai selesai.',
    'Mark a milestone on your 8-Level Career Roadmap as completed.',
    30, NULL, 'per_entity', FALSE, '/dashboard/roadmap', TRUE
  ),
  (
    'lesson_complete', 'learning_journey',
    'Menyelesaikan Satu Materi Pembelajaran', 'Complete a Learning Lesson',
    'Tonton video materi, baca ringkasan, dan selesaikan satu pelajaran di Pusat Belajar.',
    'Watch the video, review study notes, and complete one lesson in the Learning Center.',
    10, NULL, 'per_entity', FALSE, '/dashboard/learning', TRUE
  ),
  (
    'module_complete', 'learning_journey',
    'Menyelesaikan Satu Modul Kursus', 'Complete a Course Module',
    'Selesaikan seluruh pelajaran dalam satu modul kursus secara tuntas.',
    'Finish every lesson inside a course module.',
    30, NULL, 'per_entity', FALSE, '/dashboard/learning', TRUE
  ),
  (
    'quiz_pass_80', 'learning_journey',
    'Lulus Kuis dengan Nilai Minimal 80', 'Pass Quiz with Score >= 80',
    'Capai skor minimal 80 pada evaluasi kuis terverifikasi.',
    'Achieve a score of at least 80 on a verified quiz evaluation.',
    50, NULL, 'per_entity', TRUE, '/dashboard/learning', TRUE
  ),
  (
    'course_complete', 'learning_journey',
    'Menyelesaikan Satu Kursus Penuh', 'Complete a Full Course',
    'Capai progres 100% pada satu kursus di Pusat Belajar.',
    'Reach 100% completion on any course in the Learning Center.',
    150, NULL, 'per_entity', FALSE, '/dashboard/learning', TRUE
  ),
  (
    'project_approved', 'project_experience',
    'Menyelesaikan Proyek yang Disetujui', 'Complete an Approved Practice Project',
    'Kirim tugas di Lab Praktik dan dapatkan status Disetujui dari reviewer.',
    'Submit work in the Practice Lab and receive Approved status from a reviewer.',
    200, NULL, 'per_entity', TRUE, '/dashboard/projects', TRUE
  ),
  (
    'portfolio_approved', 'portfolio_development',
    'Mengunggah Proyek Portofolio Publik', 'Publish a Portfolio Project',
    'Tambahkan proyek karya nyata berstatus publik ke halaman Portofolio Anda.',
    'Add a public project showcase item to your Portfolio Builder.',
    100, NULL, 'per_entity', FALSE, '/dashboard/portfolio', TRUE
  ),
  (
    'certificate_earned', 'career_preparation',
    'Memperoleh Sertifikat Terverifikasi', 'Earn a Verified Certificate',
    'Dapatkan sertifikat resmi setelah menyelesaikan kursus yang diverifikasi admin.',
    'Receive an official verified certificate after completing a course.',
    100, NULL, 'per_entity', TRUE, '/dashboard/portfolio', TRUE
  ),
  (
    'community_mentoring', 'community_mentoring',
    'Mengikuti Sesi Mentoring / Komunitas Terverifikasi', 'Verified Mentoring / Community Activity',
    'Partisipasi aktif pada sesi mentoring atau kegiatan komunitas yang diverifikasi admin.',
    'Verified participation in an official mentoring session or community event.',
    75, NULL, 'weekly', TRUE, '/dashboard/community', TRUE
  ),
  (
    'weekly_challenge', 'challenges',
    'Menyelesaikan Tantangan Mingguan', 'Complete Weekly Challenge',
    'Selesaikan target belajar dan praktik mingguan yang diverifikasi.',
    'Complete a verified weekly learning and practice challenge.',
    75, NULL, 'weekly', TRUE, '/dashboard/xp-center', TRUE
  ),
  (
    'monthly_challenge', 'challenges',
    'Menyelesaikan Tantangan Bulanan', 'Complete Monthly Challenge',
    'Capai konsistensi bulanan dengan menyelesaikan kursus & proyek praktik.',
    'Achieve monthly consistency across courses and practical projects.',
    300, NULL, 'monthly', TRUE, '/dashboard/xp-center', TRUE
  )
ON CONFLICT (activity_code) DO NOTHING;
