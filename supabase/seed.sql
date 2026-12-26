-- ============================================================================
-- MyCareer Journey — Complete Bilingual Demo Seed Data (Indonesian + English)
-- Idempotent (ON CONFLICT DO NOTHING) — safe to re-run without duplicating rows.
-- Clearly identifies demonstration learning content and simulation projects.
-- ============================================================================

-- 1. Subscription Plans (3 Tiers)
INSERT INTO public.subscription_plans (name, price_monthly, currency, features, is_active)
VALUES
  (
    'Free',
    0,
    'IDR',
    '["Akses asesmen dasar / Basic assessments", "Roadmap karier 8 level / 8-level career roadmap", "Kursus demo gratis / Free demo courses", "Portofolio dasar / Basic portfolio"]'::jsonb,
    TRUE
  ),
  (
    'Pro',
    49000,
    'IDR',
    '["Semua 7 kategori asesmen / All 7 assessment categories", "Roadmap terpersonalisasi / Personalized roadmap", "Akses penuh kursus demo / Full demo catalog", "Analitik progres / Progress analytics"]'::jsonb,
    TRUE
  ),
  (
    'Premium',
    99000,
    'IDR',
    '["Semua fitur Pro / Everything in Pro", "Review proyek prioritas / Priority project reviews", "Sesi mentor terjadwal / Scheduled mentor access", "Panduan persiapan karier intensif / Intensive career prep"]'::jsonb,
    TRUE
  )
ON CONFLICT (name) DO NOTHING;

-- 2. Published Career Paths (4 Tracks)
INSERT INTO public.career_paths (id, title_id, title_en, description_id, description_en, category, skill_requirements, is_published)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Frontend Web Developer Pemula',
    'Junior Frontend Web Developer',
    'Jalur terstruktur dari nol menuju kemampuan membangun antarmuka web modern dan responsif.',
    'A structured path from zero to building modern, responsive web interfaces.',
    'technology',
    '["HTML & CSS", "JavaScript Dasar", "Responsive Design", "Git Dasar"]'::jsonb,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Desainer Grafis & Visual Digital',
    'Graphic & Digital Visual Designer',
    'Bangun keterampilan hierarki visual, identitas merek, dan aset konten siap portofolio.',
    'Develop visual hierarchy, brand identity, and portfolio-ready visual assets.',
    'design',
    '["Prinsip Desain", "Tipografi", "Identitas Merek", "Aset Media Sosial"]'::jsonb,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Spesialis Pemasaran Digital',
    'Digital Marketing Specialist',
    'Pelajari riset audiens, strategi konten, copywriting, dan analisis kampanye digital.',
    'Learn audience research, content strategy, copywriting, and digital campaign analytics.',
    'marketing',
    '["Riset Audiens", "Copywriting", "Strategi Konten", "Analitik Dasar"]'::jsonb,
    TRUE
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'Freelancer Digital Mandiri',
    'Independent Digital Freelancer',
    'Siapkan layanan digital terukur, personal branding, proposal klien, dan manajemen proyek.',
    'Build scoped digital services, personal branding, client proposals, and delivery workflows.',
    'business',
    '["Personal Branding", "Penentuan Harga", "Komunikasi Klien", "Manajemen Proyek"]'::jsonb,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- 3. Six Initial Bilingual Demonstration Courses (Section M)
INSERT INTO public.courses (id, title_id, title_en, description_id, description_en, category, difficulty, is_published, is_free)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '[Demo] Dasar Literasi Digital',
    '[Demo] Digital Literacy Fundamentals',
    'Kursus demo pengantar produktivitas cloud, keamanan akun, dan etika kerja digital.',
    'Demonstration course introducing cloud productivity, account safety, and digital workplace habits.',
    'technology',
    'beginner',
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '[Demo] Pengantar Desain Grafis',
    '[Demo] Introduction to Graphic Design',
    'Pelajari komposisi, warna, tipografi, dan tata letak bersih untuk proyek visual pertama Anda.',
    'Learn composition, color, typography, and clean layouts for your first visual projects.',
    'design',
    'beginner',
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '[Demo] Dasar HTML dan CSS',
    '[Demo] HTML and CSS Fundamentals',
    'Bangun halaman web responsif pertama Anda mulai dari struktur HTML semantik hingga tata letak modern.',
    'Build your first responsive webpage from semantic HTML structure to modern CSS layouts.',
    'technology',
    'beginner',
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    '[Demo] Pengantar Pemasaran Digital',
    '[Demo] Introduction to Digital Marketing',
    'Pahami perjalanan pelanggan, penulisan pesan yang jelas, dan metrik dasar kampanye digital.',
    'Understand customer journeys, clear messaging, and foundational campaign metrics.',
    'marketing',
    'beginner',
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    '[Demo] Membangun Personal Branding',
    '[Demo] Personal Branding',
    'Susun narasi profesional, profil portofolio, dan komunikasi yang membangun kepercayaan.',
    'Craft a professional narrative, portfolio profile, and trust-building communication.',
    'communication',
    'beginner',
    TRUE,
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    '[Demo] Dasar-Dasar Freelancing',
    '[Demo] Freelancing Fundamentals',
    'Panduan praktis merancang paket layanan, ruang lingkup kerja, dan pengiriman tepat waktu.',
    'Practical guide to packaging services, defining scope, and delivering reliably for clients.',
    'business',
    'beginner',
    TRUE,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;

-- Modules for all 6 courses
INSERT INTO public.course_modules (id, course_id, title_id, title_en, display_order)
VALUES
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201', 'Modul 1: Fondasi Kerja Digital', 'Module 1: Digital Workplace Foundations', 1),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222202', 'Modul 1: Prinsip Hierarki Visual', 'Module 1: Visual Hierarchy Principles', 1),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222203', 'Modul 1: Struktur Web Semantik', 'Module 1: Semantic Web Structure', 1),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222204', 'Modul 1: Audiens & Pesan Utama', 'Module 1: Audience & Value Messaging', 1),
  ('33333333-3333-4333-8333-333333333305', '22222222-2222-4222-8222-222222222205', 'Modul 1: Narasi Profesional Dari Nol', 'Module 1: Professional Narrative From Zero', 1),
  ('33333333-3333-4333-8333-333333333306', '22222222-2222-4222-8222-222222222206', 'Modul 1: Paket Layanan & Ruang Lingkup', 'Module 1: Service Packaging & Scope', 1)
ON CONFLICT (id) DO NOTHING;

-- Lessons for all 6 modules
INSERT INTO public.lessons (id, module_id, title_id, title_en, content_id, content_en, duration_minutes, display_order)
VALUES
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333301', 'Keamanan Akun & Manajemen Berkas Cloud', 'Account Safety & Cloud File Organization', 'Pelajari kata sandi unik, autentikasi dua faktor, serta manajemen folder cloud yang rapi.', 'Learn unique passwords, two-factor authentication, and clean cloud folder workflows.', 15, 1),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333302', 'Kontras, Grid, dan Keseimbangan Tipografi', 'Contrast, Grids & Typography Balance', 'Pahami cara memandu mata pembaca memakai kontras ukuran, warna, dan ruang kosong.', 'Learn how to guide the viewer eye using size contrast, color balance, and whitespace.', 18, 1),
  ('44444444-4444-4444-8444-444444444403', '33333333-3333-4333-8333-333333333303', 'Menulis Dokumen HTML5 & Layout Flexbox', 'Writing HTML5 & Flexbox Layouts', 'Gunakan elemen semantik HTML5 serta Flexbox untuk halaman responsif di ponsel dan desktop.', 'Use semantic HTML5 landmarks and Flexbox to create mobile-friendly layouts.', 20, 1),
  ('44444444-4444-4444-8444-444444444404', '33333333-3333-4333-8333-333333333304', 'Menyusun Profil Pelanggan & Pesan Nilai', 'Defining Customer Profiles & Value Copy', 'Kenali masalah utama audiens sebelum merancang konten atau halaman penawaran.', 'Identify core audience pain points before writing campaign content or offers.', 16, 1),
  ('44444444-4444-4444-8444-444444444405', '33333333-3333-4333-8333-333333333305', 'Membuat Ringkasan Profil Yang Meyakinkan', 'Crafting a Credible Profile Summary', 'Susun headline dan ringkasan jujur yang menonjolkan proyek praktik dan progres belajar.', 'Write an honest headline and summary highlighting practical projects and growth.', 14, 1),
  ('44444444-4444-4444-8444-444444444406', '33333333-3333-4333-8333-333333333306', 'Menetapkan Deliverable, Revisi & Jadwal', 'Defining Deliverables, Revisions & Timelines', 'Lindungi waktu Anda dan jaga kepuasan klien lewat kesepakatan ruang lingkup tertulis.', 'Protect your time and earn client trust through clear written deliverables.', 18, 1)
ON CONFLICT (id) DO NOTHING;

-- 4. All 7 Assessment Categories (Section K)
INSERT INTO public.assessments (id, title_id, title_en, description_id, description_en, category, is_published)
VALUES
  ('55555555-5555-4555-8555-555555555501', 'Asesmen Kepribadian Kerja', 'Work Personality Assessment', 'Panduan edukatif mengenai gaya kolaborasi dan kebiasaan pemecahan masalah.', 'Educational guidance on collaboration style and problem-solving habits.', 'personality', TRUE),
  ('55555555-5555-4555-8555-555555555502', 'Asesmen Minat Karier', 'Career Interest Assessment', 'Kenali bidang teknologi, desain, pemasaran, atau bisnis yang paling menarik bagi Anda.', 'Identify which technology, design, marketing, or business domains interest you most.', 'interest', TRUE),
  ('55555555-5555-4555-8555-555555555503', 'Pemetaan Bakat Alami', 'Natural Talent Mapping', 'Eksplorasi pola kekuatan analitis, kreatif, komunikasi, dan eksekusi Anda.', 'Explore your natural strengths across analytical, creative, communication, and execution areas.', 'talent', TRUE),
  ('55555555-5555-4555-8555-555555555504', 'Asesmen Keterampilan Dasar', 'Basic Skills Assessment', 'Ukur kesiapan praktik dasar agar roadmap dimulai dari titik yang tepat.', 'Benchmark your practical starting point so your roadmap starts at the right level.', 'basic_skills', TRUE),
  ('55555555-5555-4555-8555-555555555505', 'Asesmen Literasi Digital', 'Digital Literacy Assessment', 'Evaluasi kenyamanan terhadap alat digital, kolaborasi cloud, dan keamanan daring.', 'Evaluate readiness with digital tools, cloud workflows, and online safety.', 'digital_literacy', TRUE),
  ('55555555-5555-4555-8555-555555555506', 'Asesmen Bakat & Kecocokan Karier', 'Career Aptitude Assessment', 'Hubungkan pola pikir terstruktur dengan jalur karier digital modern.', 'Connect your problem-solving habits to realistic modern career tracks.', 'career_aptitude', TRUE),
  ('55555555-5555-4555-8555-555555555507', 'Kesiapan Kewirausahaan & Freelance', 'Entrepreneurship Readiness Assessment', 'Tinjau kesiapan komunikasi klien, penentuan ruang lingkup, dan disiplin finansial.', 'Review readiness for client communication, scoping, and financial discipline.', 'entrepreneurship', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Questions & Deterministic Options (Assessment 1 & 5)
INSERT INTO public.assessment_questions (id, assessment_id, question_id, question_en, question_type, display_order)
VALUES
  ('66666666-6666-4666-8666-666666666601', '55555555-5555-4555-8555-555555555501', 'Ketika mempelajari keterampilan baru dari nol, langkah apa yang paling nyaman bagi Anda?', 'When learning a new skill from zero, which first step feels most natural?', 'single_choice', 1),
  ('66666666-6666-4666-8666-666666666602', '55555555-5555-4555-8555-555555555501', 'Bagaimana respons Anda ketika menerima masukan konstruktif pada proyek pertama?', 'How do you respond to constructive feedback on your first project?', 'single_choice', 2),
  ('66666666-6666-4666-8666-666666666603', '55555555-5555-4555-8555-555555555505', 'Kebiasaan kata sandi manakah yang paling aman untuk akun profesional?', 'Which password habit is safest for professional accounts?', 'single_choice', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.assessment_options (id, question_id, option_id, option_en, score_value, category, display_order)
VALUES
  ('88888888-8888-4888-8888-888888888801', '66666666-6666-4666-8666-666666666601', 'Membuat jadwal latihan 30 menit setiap hari', 'Create a 30-minute daily practice schedule', 4, 'execution', 1),
  ('88888888-8888-4888-8888-888888888802', '66666666-6666-4666-8666-666666666601', 'Langsung mencoba proyek mini sambil belajar contoh', 'Build a small hands-on project alongside examples', 4, 'creativity', 2),
  ('88888888-8888-4888-8888-888888888803', '66666666-6666-4666-8666-666666666601', 'Berdiskusi dengan mentor atau komunitas belajar', 'Learn alongside a mentor or study group', 3, 'collaboration', 3),
  ('88888888-8888-4888-8888-888888888804', '66666666-6666-4666-8666-666666666602', 'Mencatat poin perbaikan lalu segera membuat revisi', 'Note action items and ship an improved revision', 4, 'resilience', 1),
  ('88888888-8888-4888-8888-888888888805', '66666666-6666-4666-8666-666666666602', 'Bertanya detail alasan di balik masukan tersebut', 'Ask clarifying questions to understand the rationale', 4, 'analytical', 2),
  ('88888888-8888-4888-8888-888888888806', '66666666-6666-4666-8666-666666666603', 'Kata sandi unik tiap akun + autentikasi dua faktor (2FA)', 'Unique strong passwords per account + 2FA', 4, 'security', 1),
  ('88888888-8888-4888-8888-888888888807', '66666666-6666-4666-8666-666666666603', 'Menggunakan satu kata sandi sama di banyak situs', 'Reusing one password across multiple websites', 1, 'security', 2)
ON CONFLICT (id) DO NOTHING;

-- 5. Initial Simulation Practice Lab Projects
INSERT INTO public.projects (id, title_id, title_en, description_id, description_en, category, difficulty, project_type, instructions, is_published)
VALUES
  (
    '77777777-7777-4777-8777-777777777701',
    'Simulasi: Halaman Landing Bisnis Lokal',
    'Simulation: Local Business Landing Page',
    'Proyek simulasi membangun halaman web profil responsif untuk UMKM lokal.',
    'Simulated project building a responsive profile webpage for a local small business.',
    'technology',
    'beginner',
    'simulation',
    '["Rancang bagian hero, layanan, dan kontak", "Pastikan tampilan rapi di ponsel dan desktop", "Unggah berkas atau tautan demo"]'::jsonb,
    TRUE
  ),
  (
    '77777777-7777-4777-8777-777777777702',
    'Simulasi: Paket Identitas Visual Merek',
    'Simulation: Starter Brand Identity Kit',
    'Proyek simulasi membuat palet warna, tipografi, dan 3 template konten sosial.',
    'Simulated project crafting a color palette, typography guide, and 3 social content templates.',
    'design',
    'beginner',
    'simulation',
    '["Tentukan 3 warna utama beserta kode hex", "Buat panduan font judul dan isi", "Ekspor 3 desain promosi konsisten"]'::jsonb,
    TRUE
  ),
  (
    '77777777-7777-4777-8777-777777777703',
    'Simulasi: Rencana Kampanye Digital 14 Hari',
    'Simulation: 14-Day Digital Launch Campaign Plan',
    'Proyek simulasi merancang kalender konten dan metrik evaluasi kampanye.',
    'Simulated project planning a 14-day content calendar and campaign KPI tracker.',
    'marketing',
    'intermediate',
    'simulation',
    '["Tentukan profil target audiens", "Susun 14 topik konten dan CTA", "Tetapkan target metrik CTR dan konversi"]'::jsonb,
    TRUE
  )
ON CONFLICT (id) DO NOTHING;
