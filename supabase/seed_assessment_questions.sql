-- Optional Idempotent Seed Supplement: Bilingual Questions & Deterministic Options for Assessments 2, 3, 4, 6, 7
-- Run in Supabase SQL Editor so ALL 7 assessments have interactive questions.

INSERT INTO public.assessment_questions (id, assessment_id, question_id, question_en, question_type, display_order)
VALUES
  ('66666666-6666-4666-8666-666666666604', '55555555-5555-4555-8555-555555555502', 'Aktivitas manakah yang paling membuat Anda antusias jika dikerjakan selama 2 jam?', 'Which activity energizes you most over a focused 2-hour block?', 'single_choice', 1),
  ('66666666-6666-4666-8666-666666666605', '55555555-5555-4555-8555-555555555503', 'Teman atau rekan kerja paling sering meminta bantuan Anda untuk hal apa?', 'What do friends or teammates most often ask your help with?', 'single_choice', 1),
  ('66666666-6666-4666-8666-666666666606', '55555555-5555-4555-8555-555555555504', 'Seberapa nyaman Anda menyusun dokumen, spreadsheet, dan presentasi digital secara rapi?', 'How comfortable are you creating clean digital documents, spreadsheets, and slides?', 'single_choice', 1),
  ('66666666-6666-4666-8666-666666666607', '55555555-5555-4555-8555-555555555506', 'Jika kunjungan situs meningkat tetapi pendaftar tetap rendah, langkah pertama Anda adalah:', 'If website visits double while signups stay flat, what do you check first?', 'single_choice', 1),
  ('66666666-6666-4666-8666-666666666608', '55555555-5555-4555-8555-555555555507', 'Sebelum menyepakati proyek freelance pertama, langkah paling tepat adalah:', 'Before agreeing to your first freelance project, what is the smartest step?', 'single_choice', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.assessment_options (id, question_id, option_id, option_en, score_value, category, display_order)
VALUES
  ('88888888-8888-4888-8888-888888888808', '66666666-6666-4666-8666-666666666604', 'Membangun halaman web atau memecahkan logika teknis', 'Building a webpage or solving technical logic', 4, 'technology', 1),
  ('88888888-8888-4888-8888-888888888809', '66666666-6666-4666-8666-666666666604', 'Merancang visual, poster, atau tata letak antarmuka', 'Designing visuals, posters, or interface layouts', 4, 'design', 2),
  ('88888888-8888-4888-8888-888888888810', '66666666-6666-4666-8666-666666666604', 'Menulis pesan promosi & merancang strategi audiens', 'Writing persuasive copy & planning audience campaigns', 4, 'marketing', 3),
  ('88888888-8888-4888-8888-888888888811', '66666666-6666-4666-8666-666666666605', 'Menyederhanakan masalah rumit menjadi langkah jelas', 'Breaking complex problems into clear steps', 4, 'analytical', 1),
  ('88888888-8888-4888-8888-888888888812', '66666666-6666-4666-8666-666666666605', 'Membuat tampilan slide atau konten terlihat rapi', 'Making slides or visual content look polished', 4, 'creativity', 2),
  ('88888888-8888-4888-8888-888888888813', '66666666-6666-4666-8666-666666666606', 'Sangat nyaman menggunakan template, rumus dasar, dan cloud', 'Very comfortable with templates, formulas, and cloud sharing', 4, 'productivity', 1),
  ('88888888-8888-4888-8888-888888888814', '66666666-6666-4666-8666-666666666606', 'Masih pemula dan siap berlatih terstruktur', 'Beginner and eager to build confidence step by step', 2, 'productivity', 2),
  ('88888888-8888-4888-8888-888888888815', '66666666-6666-4666-8666-666666666607', 'Memeriksa alur formulir, pesan halaman, dan hambatan pengguna', 'Inspect signup form friction, message clarity, and user drop-off', 4, 'problem_solving', 1),
  ('88888888-8888-4888-8888-888888888816', '66666666-6666-4666-8666-666666666607', 'Mengabaikan data dan mengganti warna tombol secara acak', 'Ignore metrics and change button colors randomly', 1, 'problem_solving', 2),
  ('88888888-8888-4888-8888-888888888817', '66666666-6666-4666-8666-666666666608', 'Menulis ruang lingkup, deliverable, batas revisi, dan tenggat secara jelas', 'Confirm written scope, deliverables, revision limits, and deadline', 4, 'client_readiness', 1),
  ('88888888-8888-4888-8888-888888888818', '66666666-6666-4666-8666-666666666608', 'Langsung bekerja tanpa kesepakatan ruang lingkup', 'Start working immediately without written scope', 1, 'client_readiness', 2)
ON CONFLICT (id) DO NOTHING;
