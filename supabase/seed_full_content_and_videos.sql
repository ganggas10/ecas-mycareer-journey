-- ============================================================================
-- MyCareer Journey — Full Content Pack (Idempotent & Non-Destructive)
-- 1. Expands ALL 7 Assessments to 5 bilingual questions each (35 total questions)
-- 2. Attaches verified, topic-matched YouTube tutorial videos to all 6 courses
--    and adds structured reading notes + Lesson 2 per course (12 video lessons)
-- Safe to run in Supabase SQL Editor — preserves all existing user data!
-- ============================================================================

-- ----------------------------------------------------------------------------
-- PART A: 35 BILINGUAL ASSESSMENT QUESTIONS (5 PER ASSESSMENT)
-- ----------------------------------------------------------------------------
INSERT INTO public.assessment_questions (id, assessment_id, question_id, question_en, question_type, display_order)
VALUES
  -- Assessment 1: Kepribadian Kerja (Q1=6601, Q2=6602 already seeded; add Q3-Q5)
  ('66666666-6666-4666-8666-666666666611', '55555555-5555-4555-8555-555555555501', 'Saat bekerja dalam tim proyek pertama, peran mana yang paling alami Anda ambil?', 'When working in a first project team, which role feels most natural to you?', 'single_choice', 3),
  ('66666666-6666-4666-8666-666666666612', '55555555-5555-4555-8555-555555555501', 'Bagaimana cara Anda menjaga fokus saat tenggat waktu proyek semakin dekat?', 'How do you stay focused when a project deadline is approaching?', 'single_choice', 4),
  ('66666666-6666-4666-8666-666666666613', '55555555-5555-4555-8555-555555555501', 'Ketika menemui kendala yang belum pernah Anda hadapi, tindakan pertama Anda adalah:', 'When you hit an unfamiliar obstacle, your first reaction is to:', 'single_choice', 5),

  -- Assessment 2: Minat Karier (Q1=6604; add Q2-Q5)
  ('66666666-6666-4666-8666-666666666622', '55555555-5555-4555-8555-555555555502', 'Jenis proyek akhir mana yang paling ingin Anda pajang di portofolio publik Anda?', 'Which finished project would you be proudest to showcase in your public portfolio?', 'single_choice', 2),
  ('66666666-6666-4666-8666-666666666623', '55555555-5555-4555-8555-555555555502', 'Konten edukasi mana yang paling sering Anda tonton atau baca di waktu luang?', 'Which educational topics do you naturally watch or read in your spare time?', 'single_choice', 3),
  ('66666666-6666-4666-8666-666666666624', '55555555-5555-4555-8555-555555555502', 'Jika diberi tugas membantu UMKM lokal berkembang, bagian mana yang paling menarik bagi Anda?', 'If helping a local small business grow, which part excites you most?', 'single_choice', 4),
  ('66666666-6666-4666-8666-666666666625', '55555555-5555-4555-8555-555555555502', 'Lingkungan kerja seperti apa yang paling Anda impikan dalam 1–2 tahun ke depan?', 'What kind of work environment appeals to you most over the next 1–2 years?', 'single_choice', 5),

  -- Assessment 3: Pemetaan Bakat (Q1=6605; add Q2-Q5)
  ('66666666-6666-4666-8666-666666666632', '55555555-5555-4555-8555-555555555503', 'Saat melihat sebuah produk digital atau aplikasi, hal pertama yang langsung Anda perhatikan adalah:', 'When using a digital product or website, what do you notice first?', 'single_choice', 2),
  ('66666666-6666-4666-8666-666666666633', '55555555-5555-4555-8555-555555555503', 'Bagaimana cara Anda biasanya menjelaskan topik rumit kepada orang lain?', 'How do you usually explain a complex topic to someone else?', 'single_choice', 3),
  ('66666666-6666-4666-8666-666666666634', '55555555-5555-4555-8555-555555555503', 'Dalam situasi penuh ide baru, kekuatan terbesar Anda adalah:', 'When surrounded by new ideas, your strongest contribution is:', 'single_choice', 4),
  ('66666666-6666-4666-8666-666666666635', '55555555-5555-4555-8555-555555555503', 'Pujian apa yang paling sering Anda terima dari guru, mentor, atau rekan?', 'Which compliment do you hear most often from teachers, mentors, or peers?', 'single_choice', 5),

  -- Assessment 4: Keterampilan Dasar (Q1=6606; add Q2-Q5)
  ('66666666-6666-4666-8666-666666666642', '55555555-5555-4555-8555-555555555504', 'Seberapa terbiasa Anda menulis email profesional atau ringkasan kerja yang singkat dan jelas?', 'How comfortable are you writing concise, professional emails or project summaries?', 'single_choice', 2),
  ('66666666-6666-4666-8666-666666666643', '55555555-5555-4555-8555-555555555504', 'Bagaimana kebiasaan Anda dalam mengatur jadwal belajar dan catatan harian?', 'How do you currently manage your study schedule and daily notes?', 'single_choice', 3),
  ('66666666-6666-4666-8666-666666666644', '55555555-5555-4555-8555-555555555504', 'Saat diminta mencari informasi kredibel di internet untuk sebuah tugas, cara Anda adalah:', 'When researching credible information online for a task, you usually:', 'single_choice', 4),
  ('66666666-6666-4666-8666-666666666645', '55555555-5555-4555-8555-555555555504', 'Seberapa siap Anda mempresentasikan hasil karya Anda selama 3 menit?', 'How ready are you to present your finished work clearly in 3 minutes?', 'single_choice', 5),

  -- Assessment 5: Literasi Digital (Q1=6603; add Q2-Q5)
  ('66666666-6666-4666-8666-666666666652', '55555555-5555-4555-8555-555555555505', 'Anda menerima email mendesak berisi tautan login akun bank dari alamat pengirim mencurigakan. Apa tindakan terbaik?', 'You receive an urgent email with a bank login link from an unfamiliar sender address. What is the safest action?', 'single_choice', 2),
  ('66666666-6666-4666-8666-666666666653', '55555555-5555-4555-8555-555555555505', 'Saat membagikan dokumen Google Drive untuk dilihat klien (tanpa boleh diubah), izin mana yang tepat?', 'When sharing a Google Drive document for a client to read without editing, which permission is right?', 'single_choice', 3),
  ('66666666-6666-4666-8666-666666666654', '55555555-5555-4555-8555-555555555505', 'Bagaimana cara terbaik menyimpan berkas proyek agar tidak hilang jika laptop bermasalah?', 'What is the best practice to prevent losing project files if your laptop fails?', 'single_choice', 4),
  ('66666666-6666-4666-8666-666666666655', '55555555-5555-4555-8555-555555555505', 'Format penamaan file manakah yang paling profesional untuk dikirim ke perekrut atau klien?', 'Which file naming format is most professional when submitting work to a recruiter or client?', 'single_choice', 5),

  -- Assessment 6: Kecocokan Karier (Q1=6607; add Q2-Q5)
  ('66666666-6666-4666-8666-666666666662', '55555555-5555-4555-8555-555555555506', 'Sebuah poster promosi memiliki banyak teks sehingga pembaca bingung fokus utamanya. Solusi terbaik:', 'A promotional poster has too much text and viewers miss the main message. Your best fix:', 'single_choice', 2),
  ('66666666-6666-4666-8666-666666666663', '55555555-5555-4555-8555-555555555506', 'Halaman web terlihat rapi di laptop tetapi tombolnya terpotong di ponsel. Apa langkah Anda?', 'A webpage looks great on desktop but buttons overflow on mobile screens. What do you do?', 'single_choice', 3),
  ('66666666-6666-4666-8666-666666666664', '55555555-5555-4555-8555-555555555506', 'Anda diminta meningkatkan keterlibatan akun media sosial baru dari nol. Strategi awal paling sehat adalah:', 'You are asked to grow a brand-new social media account from zero. The healthiest initial strategy is:', 'single_choice', 4),
  ('66666666-6666-4666-8666-666666666665', '55555555-5555-4555-8555-555555555506', 'Jika Anda belum memenuhi 100% syarat lowongan kerja pemula, langkah paling realistis adalah:', 'If you do not yet meet 100% of an entry-level job listing, the smartest step is to:', 'single_choice', 5),

  -- Assessment 7: Kesiapan Kewirausahaan & Freelance (Q1=6608; add Q2-Q5)
  ('66666666-6666-4666-8666-666666666672', '55555555-5555-4555-8555-555555555507', 'Klien meminta tambahan 5 fitur besar di luar kesepakatan awal tanpa tambahan biaya. Sikap profesional Anda:', 'A client requests 5 extra major features outside the agreed scope for free. Your professional response:', 'single_choice', 2),
  ('66666666-6666-4666-8666-666666666673', '55555555-5555-4555-8555-555555555507', 'Bagaimana cara paling bijak menetapkan harga layanan pertama saat baru memulai freelance?', 'What is the wisest way to price your first freelance service as a beginner?', 'single_choice', 3),
  ('66666666-6666-4666-8666-666666666674', '55555555-5555-4555-8555-555555555507', 'Anda menyadari pengerjaan proyek akan terlambat 1 hari karena kendala teknis. Kapan Anda memberi tahu klien?', 'You realize a deliverable will be 1 day late due to a technical blocker. When do you inform the client?', 'single_choice', 4),
  ('66666666-6666-4666-8666-666666666675', '55555555-5555-4555-8555-555555555507', 'Bagaimana cara sehat memisahkan pemasukan proyek freelance dengan uang pribadi?', 'What is a healthy habit for managing freelance income alongside personal finances?', 'single_choice', 5)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- PART B: DETERMINISTIC SCORED OPTIONS FOR ALL NEW QUESTIONS
-- ----------------------------------------------------------------------------
INSERT INTO public.assessment_options (id, question_id, option_id, option_en, score_value, category, display_order)
VALUES
  -- Assessment 1 Q3-Q5
  ('88888888-8888-4888-8888-888888888821', '66666666-6666-4666-8666-666666666611', 'Menyusun daftar tugas dan memantau tenggat waktu tim', 'Organizing the task list and tracking team milestones', 4, 'execution', 1),
  ('88888888-8888-4888-8888-888888888822', '66666666-6666-4666-8666-666666666611', 'Mengusulkan konsep visual atau ide solusi kreatif', 'Proposing creative concepts or visual approaches', 4, 'creativity', 2),
  ('88888888-8888-4888-8888-888888888823', '66666666-6666-4666-8666-666666666611', 'Menjembatani komunikasi dan merangkum kesepakatan diskusi', 'Bridging communication and summarizing team agreements', 4, 'collaboration', 3),

  ('88888888-8888-4888-8888-888888888824', '66666666-6666-4666-8666-666666666612', 'Memecah sisa pekerjaan menjadi prioritas kecil yang bisa langsung selesai', 'Breaking remaining work into small high-priority chunks', 4, 'execution', 1),
  ('88888888-8888-4888-8888-888888888825', '66666666-6666-4666-8666-666666666612', 'Meminta masukan cepat agar tidak membuang waktu di arah yang keliru', 'Asking for quick feedback to avoid wasted effort', 3, 'collaboration', 2),
  ('88888888-8888-4888-8888-888888888826', '66666666-6666-4666-8666-666666666612', 'Menunda hingga menit terakhir karena merasa kewalahan', 'Procrastinating until the last minute when feeling overwhelmed', 1, 'resilience', 3),

  ('88888888-8888-4888-8888-888888888827', '66666666-6666-4666-8666-666666666613', 'Membaca dokumentasi, mencari contoh, dan mencoba eksperimen terukur', 'Reading documentation, studying examples, and testing hypotheses', 4, 'analytical', 1),
  ('88888888-8888-4888-8888-888888888828', '66666666-6666-4666-8666-666666666613', 'Menuliskan pertanyaan spesifik lalu bertanya ke komunitas/mentor', 'Writing a clear question and asking a community or mentor', 4, 'collaboration', 2),
  ('88888888-8888-4888-8888-888888888829', '66666666-6666-4666-8666-666666666613', 'Berhenti mengerjakan proyek karena takut salah', 'Stopping the project out of fear of making mistakes', 1, 'resilience', 3),

  -- Assessment 2 Q2-Q5
  ('88888888-8888-4888-8888-888888888831', '66666666-6666-4666-8666-666666666622', 'Website responsif interaktif dengan kode bersih', 'An interactive responsive website with clean code', 4, 'technology', 1),
  ('88888888-8888-4888-8888-888888888832', '66666666-6666-4666-8666-666666666622', 'Paket identitas merek, logo, dan kit media sosial', 'A cohesive brand identity kit and social templates', 4, 'design', 2),
  ('88888888-8888-4888-8888-888888888833', '66666666-6666-4666-8666-666666666622', 'Studi kasus kampanye pemasaran dengan metrik pertumbuhan', 'A digital campaign case study with audience metrics', 4, 'marketing', 3),
  ('88888888-8888-4888-8888-888888888834', '66666666-6666-4666-8666-666666666622', 'Rencana layanan freelance lengkap dengan proposal & alur kerja', 'A freelance service catalog with client proposal workflow', 4, 'business', 4),

  ('88888888-8888-4888-8888-888888888835', '66666666-6666-4666-8666-666666666623', 'Tutorial pemrograman, teknologi web, dan otomasi digital', 'Coding tutorials, web technology, and digital tools', 4, 'technology', 1),
  ('88888888-8888-4888-8888-888888888836', '66666666-6666-4666-8666-666666666623', 'Inspirasi desain grafis, UI/UX, warna, dan tipografi', 'Graphic design, UI/UX, color theory, and typography', 4, 'design', 2),
  ('88888888-8888-4888-8888-888888888837', '66666666-6666-4666-8666-666666666623', 'Strategi konten, copywriting, dan psikologi audiens', 'Content strategy, copywriting, and audience psychology', 4, 'marketing', 3),
  ('88888888-8888-4888-8888-888888888838', '66666666-6666-4666-8666-666666666623', 'Membangun bisnis kecil, freelance, dan negosiasi klien', 'Small business building, freelancing, and client strategy', 4, 'business', 4),

  ('88888888-8888-4888-8888-888888888839', '66666666-6666-4666-8666-666666666624', 'Membangun halaman website katalog & formulir pemesanan', 'Building their catalog website and inquiry form', 4, 'technology', 1),
  ('88888888-8888-4888-8888-888888888840', '66666666-6666-4666-8666-666666666624', 'Merapikan tampilan visual kemasan, menu, dan feed sosial', 'Refreshing their visual identity, menu, and social templates', 4, 'design', 2),
  ('88888888-8888-4888-8888-888888888841', '66666666-6666-4666-8666-666666666624', 'Menyusun strategi promosi 30 hari agar makin dikenal pelanggan', 'Planning a 30-day promotion strategy to reach customers', 4, 'marketing', 3),

  ('88888888-8888-4888-8888-888888888842', '66666666-6666-4666-8666-666666666625', 'Tim produk teknologi (Frontend / Web / IT Support)', 'A tech product team (Frontend / Web / IT Support)', 4, 'technology', 1),
  ('88888888-8888-4888-8888-888888888843', '66666666-6666-4666-8666-666666666625', 'Studio kreatif atau tim desain konten digital', 'A creative studio or digital design team', 4, 'design', 2),
  ('88888888-8888-4888-8888-888888888844', '66666666-6666-4666-8666-666666666625', 'Freelancer mandiri melayani klien lokal maupun global', 'Independent freelancer serving local or global clients', 4, 'business', 3),

  -- Assessment 3 Q2-Q5
  ('88888888-8888-4888-8888-888888888845', '66666666-6666-4666-8666-666666666632', 'Alur logika fitur, kecepatan, dan kemudahan navigasinya', 'Feature logic, speed, and workflow structure', 4, 'analytical', 1),
  ('88888888-8888-4888-8888-888888888846', '66666666-6666-4666-8666-666666666632', 'Keseimbangan warna, tipografi, dan estetika visualnya', 'Color harmony, typography, and visual aesthetics', 4, 'creativity', 2),
  ('88888888-8888-4888-8888-888888888847', '66666666-6666-4666-8666-666666666632', 'Kejelasan kalimat dan cara produk meyakinkan penggunanya', 'Clarity of messaging and how it persuades users', 4, 'communication', 3),

  ('88888888-8888-4888-8888-888888888848', '66666666-6666-4666-8666-666666666633', 'Menggunakan daftar langkah bernomor dan perbandingan logis', 'Using numbered steps and logical comparisons', 4, 'analytical', 1),
  ('88888888-8888-4888-8888-888888888849', '66666666-6666-4666-8666-666666666633', 'Membuat sketsa visual, diagram, atau contoh nyata', 'Drawing visual sketches, diagrams, or concrete examples', 4, 'creativity', 2),
  ('88888888-8888-4888-8888-888888888850', '66666666-6666-4666-8666-666666666633', 'Menceritakan analogi sederhana yang dekat dengan kehidupan sehari-hari', 'Using relatable everyday stories and analogies', 4, 'communication', 3),

  ('88888888-8888-4888-8888-888888888851', '66666666-6666-4666-8666-666666666634', 'Menyaring ide mana yang paling realistis dieksekusi minggu ini', 'Filtering which idea is most realistic to execute this week', 4, 'execution', 1),
  ('88888888-8888-4888-8888-888888888852', '66666666-6666-4666-8666-666666666634', 'Menggabungkan beberapa ide menjadi konsep baru yang unik', 'Combining ideas into a fresh original concept', 4, 'creativity', 2),
  ('88888888-8888-4888-8888-888888888853', '66666666-6666-4666-8666-666666666634', 'Menganalisis risiko dan data pendukung tiap opsi', 'Analyzing risks and supporting facts for each option', 4, 'analytical', 3),

  ('88888888-8888-4888-8888-888888888854', '66666666-6666-4666-8666-666666666635', 'Teliti, terstruktur, dan bisa diandalkan tepat waktu', 'Detail-oriented, structured, and reliable on deadlines', 4, 'execution', 1),
  ('88888888-8888-4888-8888-888888888855', '66666666-6666-4666-8666-666666666635', 'Punya selera visual bagus dan ide-ide segar', 'Great visual taste and fresh creative ideas', 4, 'creativity', 2),
  ('88888888-8888-4888-8888-888888888856', '66666666-6666-4666-8666-666666666635', 'Enak diajak diskusi dan mampu menjelaskan dengan jernih', 'Easy to collaborate with and explains ideas clearly', 4, 'communication', 3),

  -- Assessment 4 Q2-Q5
  ('88888888-8888-4888-8888-888888888857', '66666666-6666-4666-8666-666666666642', 'Sudah terbiasa menulis email rapi lengkap dengan subjek dan tindak lanjut jelas', 'Comfortable writing concise emails with clear subject and next steps', 4, 'communication', 1),
  ('88888888-8888-4888-8888-888888888858', '66666666-6666-4666-8666-666666666642', 'Bisa menulis pesan dasar tetapi masih perlu contoh struktur profesional', 'Can write basic messages and wants structured professional templates', 3, 'communication', 2),
  ('88888888-8888-4888-8888-888888888859', '66666666-6666-4666-8666-666666666642', 'Belum pernah menulis email profesional sebelumnya', 'Have never written a formal professional email before', 1, 'communication', 3),

  ('88888888-8888-4888-8888-888888888860', '66666666-6666-4666-8666-666666666643', 'Rutin memakai kalender/to-do list dan meninjau target mingguan', 'Consistently use a calendar/to-do list and review weekly goals', 4, 'productivity', 1),
  ('88888888-8888-4888-8888-888888888861', '66666666-6666-4666-8666-666666666643', 'Kadang mencatat target, namun masih sering lupa konsisten', 'Write down goals occasionally but still building consistency', 3, 'productivity', 2),
  ('88888888-8888-4888-8888-888888888862', '66666666-6666-4666-8666-666666666643', 'Belum memiliki sistem jadwal atau catatan belajar teratur', 'Do not have a regular study schedule or note system yet', 1, 'productivity', 3),

  ('88888888-8888-4888-8888-888888888863', '66666666-6666-4666-8666-666666666644', 'Membandingkan beberapa sumber resmi/kredibel lalu merangkum poin intinya', 'Cross-checking multiple credible sources and summarizing key takeaways', 4, 'research', 1),
  ('88888888-8888-4888-8888-888888888864', '66666666-6666-4666-8666-666666666644', 'Membaca hasil teratas di pencarian dan mencatat bagian yang relevan', 'Reading top search results and taking notes on relevant sections', 3, 'research', 2),
  ('88888888-8888-4888-8888-888888888865', '66666666-6666-4666-8666-666666666644', 'Langsung menyalin informasi pertama tanpa mengecek sumbernya', 'Copying the first result without checking source credibility', 1, 'research', 3),

  ('88888888-8888-4888-8888-888888888866', '66666666-6666-4666-8666-666666666645', 'Siap menjelaskan latar belakang, proses, dan hasil proyek secara runtut', 'Ready to walk through context, process, and outcome clearly', 4, 'communication', 1),
  ('88888888-8888-4888-8888-888888888867', '66666666-6666-4666-8666-666666666645', 'Cukup siap jika dibantu catatan poin atau latihan singkat dulu', 'Comfortable with brief bullet notes and a short rehearsal', 3, 'communication', 2),
  ('88888888-8888-4888-8888-888888888868', '66666666-6666-4666-8666-666666666645', 'Masih sangat gugup dan butuh latihan presentasi bertahap', 'Still very nervous and eager for step-by-step practice', 2, 'communication', 3),

  -- Assessment 5 Q2-Q5 (Digital Literacy)
  ('88888888-8888-4888-8888-888888888869', '66666666-6666-4666-8666-666666666652', 'Jangan klik tautan; verifikasi langsung lewat aplikasi/situs resmi bank', 'Do not click the link; verify directly via the official bank app or site', 4, 'security', 1),
  ('88888888-8888-4888-8888-888888888870', '66666666-6666-4666-8666-666666666652', 'Klik tautan untuk melihat tampilannya terlebih dahulu', 'Click the link first to see what the page looks like', 1, 'security', 2),
  ('88888888-8888-4888-8888-888888888871', '66666666-6666-4666-8666-666666666652', 'Membalas email dengan menyebutkan nama pengguna untuk bertanya', 'Reply to the email with your username to confirm', 1, 'security', 3),

  ('88888888-8888-4888-8888-888888888872', '66666666-6666-4666-8666-666666666653', 'Viewer / Pelihat (hanya baca)', 'Viewer (read-only access)', 4, 'cloud_workflow', 1),
  ('88888888-8888-4888-8888-888888888873', '66666666-6666-4666-8666-666666666653', 'Editor untuk semua orang yang punya tautan', 'Editor for anyone with the link', 1, 'cloud_workflow', 2),
  ('88888888-8888-4888-8888-888888888874', '66666666-6666-4666-8666-666666666653', 'Commenter (boleh memberi komentar tanpa mengubah isi)', 'Commenter (feedback allowed without editing body)', 3, 'cloud_workflow', 3),

  ('88888888-8888-4888-8888-888888888875', '66666666-6666-4666-8666-666666666654', 'Menyimpan salinan terstruktur di penyimpanan cloud (Drive/GitHub) dan backup lokal', 'Keeping organized cloud backups (Drive/GitHub) plus local copies', 4, 'cloud_workflow', 1),
  ('88888888-8888-4888-8888-888888888876', '66666666-6666-4666-8666-666666666654', 'Hanya menyimpan di folder Desktop tanpa salinan cadangan', 'Saving only on the laptop Desktop with no backup', 1, 'cloud_workflow', 2),

  ('88888888-8888-4888-8888-888888888877', '66666666-6666-4666-8666-666666666655', 'CV_AndiPratama_Frontend_2026.pdf', 'CV_AndiPratama_Frontend_2026.pdf', 4, 'digital_etiquette', 1),
  ('88888888-8888-4888-8888-888888888878', '66666666-6666-4666-8666-666666666655', 'final_fix_beneran_revisi333.pdf', 'final_fix_really_final_v333.pdf', 1, 'digital_etiquette', 2),

  -- Assessment 6 Q2-Q5 (Career Aptitude)
  ('88888888-8888-4888-8888-888888888879', '66666666-6666-4666-8666-666666666662', 'Pangkas teks ke 1 pesan utama, perbesar judul, dan tambah ruang kosong (whitespace)', 'Trim to 1 clear headline, establish size hierarchy, and add whitespace', 4, 'design_thinking', 1),
  ('88888888-8888-4888-8888-888888888880', '66666666-6666-4666-8666-666666666662', 'Tambahkan lebih banyak warna neon agar semua kalimat mencolok', 'Add more neon colors so every sentence stands out equally', 1, 'design_thinking', 2),

  ('88888888-8888-4888-8888-888888888881', '66666666-6666-4666-8666-666666666663', 'Gunakan DevTools mode mobile lalu perbaiki layout dengan Flexbox/Grid & flex-wrap', 'Inspect in mobile DevTools and fix layout using responsive Flexbox/Grid wrapping', 4, 'problem_solving', 1),
  ('88888888-8888-4888-8888-888888888882', '66666666-6666-4666-8666-666666666663', 'Biarkan saja karena pengguna bisa menggeser layar ke kanan', 'Leave it broken since mobile users can scroll sideways', 1, 'problem_solving', 2),

  ('88888888-8888-4888-8888-888888888883', '66666666-6666-4666-8666-666666666664', 'Tentukan profil audiens, buat konten edukatif konsisten, dan evaluasi metrik mingguan', 'Define target audience, publish consistent helpful content, and review weekly metrics', 4, 'marketing_logic', 1),
  ('88888888-8888-4888-8888-888888888884', '66666666-6666-4666-8666-666666666664', 'Membeli pengikut palsu agar terlihat populer seketika', 'Buy fake followers to look popular overnight', 1, 'marketing_logic', 2),

  ('88888888-8888-4888-8888-888888888885', '66666666-6666-4666-8666-666666666665', 'Petakan 2–3 skill utama yang kurang, buat proyek simulasi portofolio, lalu tetap melamar secara jujur', 'Identify 2–3 missing core skills, build a portfolio project, and apply honestly', 4, 'career_strategy', 1),
  ('88888888-8888-4888-8888-888888888886', '66666666-6666-4666-8666-666666666665', 'Menulis keahlian yang belum dikuasai di CV agar dipanggil wawancara', 'List unmastered skills on your CV just to get an interview', 1, 'career_strategy', 2),

  -- Assessment 7 Q2-Q5 (Entrepreneurship & Freelance)
  ('88888888-8888-4888-8888-888888888887', '66666666-6666-4666-8666-666666666672', 'Jelaskan dengan sopan bahwa fitur tersebut di luar ruang lingkup awal dan tawarkan estimasi biaya/waktu tambahan', 'Politely explain it is outside initial scope and propose an add-on quote & timeline', 4, 'client_readiness', 1),
  ('88888888-8888-4888-8888-888888888888', '66666666-6666-4666-8666-666666666672', 'Mengerjakan semuanya gratis meski jadwal berantakan', 'Do all extra work for free even if your schedule collapses', 1, 'client_readiness', 2),

  ('88888888-8888-4888-8888-888888888889', '66666666-6666-4666-8666-666666666673', 'Hitung estimasi jam kerja, nilai deliverable, dan riset pasar pemula agar adil bagi kedua pihak', 'Calculate estimated hours, deliverable value, and fair beginner market rates', 4, 'financial_discipline', 1),
  ('88888888-8888-4888-8888-888888888890', '66666666-6666-4666-8666-666666666673', 'Menentukan harga asal-asalan tanpa menghitung waktu pengerjaan', 'Guess a random price without estimating effort or revisions', 1, 'financial_discipline', 2),

  ('88888888-8888-4888-8888-888888888891', '66666666-6666-4666-8666-666666666674', 'Segera memberi kabar lebih awal disertai progres saat ini dan jadwal pengiriman baru yang pasti', 'Notify early with current progress and a reliable revised delivery time', 4, 'professionalism', 1),
  ('88888888-8888-4888-8888-888888888892', '66666666-6666-4666-8666-666666666674', 'Menghilang hingga proyek selesai beberapa hari setelah tenggat', 'Go silent until the work is finished days past the deadline', 1, 'professionalism', 2),

  ('88888888-8888-4888-8888-888888888893', '66666666-6666-4666-8666-666666666675', 'Mencatat setiap pemasukan/pengeluaran proyek dan menyisihkan dana cadangan serta alat kerja', 'Track project income/expenses separately and set aside reserves for tools & taxes', 4, 'financial_discipline', 1),
  ('88888888-8888-4888-8888-888888888894', '66666666-6666-4666-8666-666666666675', 'Langsung menghabiskan seluruh pembayaran tanpa pencatatan', 'Spend every payment immediately without tracking', 1, 'financial_discipline', 2)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- PART C: ATTACH VERIFIED TOPIC-MATCHED YOUTUBE TUTORIAL VIDEOS TO EXISTING LESSONS
-- ----------------------------------------------------------------------------
UPDATE public.lessons
SET
  video_url = 'https://www.youtube.com/watch?v=vXskOqeNiTM',
  content_id = E'Keamanan akun adalah fondasi karier digital modern.\n\nPoin Praktik Utama:\n1. Gunakan kata sandi unik sepanjang minimal 12 karakter untuk setiap layanan profesional.\n2. Aktifkan Autentikasi Dua Faktor (2FA) pada email utama, GitHub, dan penyimpanan cloud.\n3. Kenali ciri tautan phishing: domain pengirim tidak resmi, rasa panik mendesak, dan permintaan OTP.\n\nLatihan Singkat: Periksa kembali keamanan email utama Anda hari ini dan aktifkan 2FA.',
  content_en = E'Account safety is the foundation of a reliable digital career.\n\nKey Practice Points:\n1. Use a unique password (12+ characters) for every professional platform.\n2. Enable Two-Factor Authentication (2FA) on your primary email, GitHub, and cloud storage.\n3. Spot phishing warning signs: unfamiliar sender domains, artificial urgency, and OTP requests.\n\nQuick Action: Audit your primary email security today and turn on 2FA.'
WHERE id = '44444444-4444-4444-8444-444444444401';

UPDATE public.lessons
SET
  video_url = 'https://www.youtube.com/watch?v=X7mN5gheohY',
  content_id = E'Desain grafis yang kuat selalu dimulai dari keterbacaan dan hierarki visual yang jelas.\n\nPoin Praktik Utama:\n1. Kontras: Bedakan ukuran judul, subjudul, dan teks isi agar mata pembaca langsung menangkap pesan utama.\n2. Keseimbangan & Ruang Kosong (Whitespace): Jangan memenuhi seluruh kanvas; ruang kosong membuat desain terlihat premium.\n3. Konsistensi Grid: Gunakan margin dan perataan (alignment) yang rapi pada setiap elemen.\n\nLatihan Singkat: Buat 1 poster pengumuman sederhana dengan maksimal 2 jenis font dan 3 warna.',
  content_en = E'Strong graphic design always starts with readability and clear visual hierarchy.\n\nKey Practice Points:\n1. Contrast: Separate headline, subheading, and body scale so viewers catch the key message immediately.\n2. Balance & Whitespace: Avoid crowding the canvas — generous breathing room elevates polish.\n3. Grid Alignment: Keep margins and element alignment consistent across the composition.\n\nQuick Action: Design one clean announcement graphic using at most 2 fonts and 3 colors.'
WHERE id = '44444444-4444-4444-8444-444444444402';

UPDATE public.lessons
SET
  video_url = 'https://www.youtube.com/watch?v=nbsz6muQRT4',
  content_id = E'HTML5 semantik dan CSS Flexbox adalah keterampilan inti untuk membangun halaman web responsif.\n\nPoin Praktik Utama:\n1. Gunakan tag semantik (<header>, <nav>, <main>, <section>, <footer>) agar struktur ramah aksesibilitas dan SEO.\n2. Pahami Main Axis vs Cross Axis di CSS Flexbox (display: flex, justify-content, align-items, gap, flex-wrap).\n3. Uji tampilan halaman di layar sempit (ponsel) agar tombol dan kartu tidak terpotong.\n\nLatihan Singkat: Bangun satu komponen kartu profil responsif dengan Flexbox.',
  content_en = E'Semantic HTML5 and CSS Flexbox form the backbone of responsive web layouts.\n\nKey Practice Points:\n1. Use semantic landmarks (<header>, <nav>, <main>, <section>, <footer>) for accessibility and SEO.\n2. Master Flexbox Main Axis vs Cross Axis (display: flex, justify-content, align-items, gap, flex-wrap).\n3. Preview layouts on mobile widths so cards and buttons wrap cleanly without overflow.\n\nQuick Action: Build a responsive profile card component using Flexbox.'
WHERE id = '44444444-4444-4444-8444-444444444403';

UPDATE public.lessons
SET
  video_url = 'https://www.youtube.com/watch?v=RfNuj1LeGRY',
  content_id = E'Pemasaran digital yang efektif berangkat dari pemahaman masalah nyata audiens, bukan sekadar promosi produk.\n\nPoin Praktik Utama:\n1. Susun Buyer Persona: siapa audiens Anda, apa masalah utamanya, dan di platform mana mereka aktif.\n2. Pesan Nilai (Value Copy): jelaskan manfaat konkret dalam 1 kalimat pembuka yang mudah dipahami.\n3. Call-to-Action (CTA): arahkan audiens ke 1 tindakan jelas di akhir setiap konten.\n\nLatihan Singkat: Tulis 1 profil audiens dan 3 ide konten edukatif untuk bisnis lokal di sekitar Anda.',
  content_en = E'Effective digital marketing starts with understanding real audience pain points rather than hard-selling.\n\nKey Practice Points:\n1. Define a Buyer Persona: who your audience is, their core friction, and where they spend time.\n2. Value Copy: communicate the concrete benefit clearly in the opening sentence.\n3. Clear Call-to-Action (CTA): guide readers toward one focused next step.\n\nQuick Action: Write one customer persona and 3 helpful content ideas for a local small business.'
WHERE id = '44444444-4444-4444-8444-444444444404';

UPDATE public.lessons
SET
  video_url = 'https://www.youtube.com/watch?v=xUd2nz6FIMM',
  content_id = E'Personal branding bagi pemula bukan berarti berpura-pura berpengalaman — melainkan mendokumentasikan progres belajar dan karya Anda secara jujur dan konsisten.\n\nPoin Praktik Utama:\n1. Formula Headline: [Peran/Fokus Belajar] | [Keterampilan Inti] | [Nilai yang Anda Bangun].\n2. Ringkasan Profil: ceritakan latar belakang singkat, proyek simulasi/praktik yang telah diselesaikan, dan tujuan karier Anda.\n3. Bukti Karya: tautkan portofolio publik (/portfolio/username) Anda agar perekrut melihat bukti konkret.\n\nLatihan Singkat: Perbarui Headline dan Ringkasan di menu Portofolio MyCareer Journey Anda.',
  content_en = E'Personal branding from zero is not pretending to be an expert — it is documenting your skills, consistency, and practice work honestly.\n\nKey Practice Points:\n1. Headline Formula: [Target Role/Focus] | [Core Skills] | [Value You Build].\n2. Credible Summary: share your brief background, completed simulation/practice projects, and career focus.\n3. Proof of Work: link your public portfolio (/portfolio/username) so recruiters see tangible execution.\n\nQuick Action: Update your Headline and Professional Summary inside the MyCareer Journey Portfolio Builder.'
WHERE id = '44444444-4444-4444-8444-444444444405';

UPDATE public.lessons
SET
  video_url = 'https://www.youtube.com/watch?v=BoXWT9Rv8ZA',
  content_id = E'Kesuksesan proyek freelance pertama sangat ditentukan oleh kejelasan ruang lingkup sejak awal.\n\nPoin Praktik Utama:\n1. Deliverable Tertulis: sebutkan format hasil akhir, jumlah halaman/desain, dan spesifikasi teknis.\n2. Batas Revisi: sepakati jumlah revisi minor (misalnya 2x revisi) sebelum mulai bekerja.\n3. Jadwal & Komunikasi: kirim pembaruan progres secara berkala agar klien merasa tenang dan percaya.\n\nLatihan Singkat: Buat daftar paket layanan pemula Anda lengkap dengan estimasi durasi dan deliverable.',
  content_en = E'Success on your first freelance engagement starts with crystal-clear written scope.\n\nKey Practice Points:\n1. Written Deliverables: specify file formats, number of screens/assets, and clear expectations.\n2. Revision Limits: agree on a fair revision cap (e.g. 2 rounds) before starting work.\n3. Proactive Updates: share regular progress checkpoints so clients trust your delivery.\n\nQuick Action: Draft one starter freelance service package with deliverables and timeline.'
WHERE id = '44444444-4444-4444-8444-444444444406';

-- ----------------------------------------------------------------------------
-- PART D: ADD LESSON 2 (WITH VERIFIED VIDEOS) TO ALL 6 DEMO COURSES (12 TOTAL LESSONS)
-- ----------------------------------------------------------------------------
INSERT INTO public.lessons (id, module_id, title_id, title_en, content_id, content_en, video_url, duration_minutes, display_order)
VALUES
  (
    '44444444-4444-4444-8444-444444444411',
    '33333333-3333-4333-8333-333333333301',
    'Praktik Manajemen Folder & Kolaborasi Google Drive',
    'Hands-On Cloud Folder Organization & Google Drive Collaboration',
    E'Pelajari cara menyusun struktur folder cloud yang profesional, mengatur izin akses (Viewer/Commenter/Editor), serta membagikan dokumen kerja secara aman.',
    E'Learn how to structure professional cloud folders, configure safe sharing permissions (Viewer/Commenter/Editor), and collaborate smoothly with teams or clients.',
    'https://www.youtube.com/watch?v=_n0146yD8CI',
    25,
    2
  ),
  (
    '44444444-4444-4444-8444-444444444412',
    '33333333-3333-4333-8333-333333333302',
    'Fondasi Warna, Komposisi & Identitas Visual',
    'Color Theory, Composition & Brand Visual Foundations',
    E'Pahami psikologi warna, palet warna harmonis (60-30-10 rule), serta penerapan prinsip desain grafis pada materi identitas merek dan konten promosi.',
    E'Understand color psychology, balanced color palettes (60-30-10 rule), and applying core graphic design principles to brand kits and promotional visuals.',
    'https://www.youtube.com/watch?v=GQS7wPujL2k',
    22,
    2
  ),
  (
    '44444444-4444-4444-8444-444444444413',
    '33333333-3333-4333-8333-333333333303',
    'Tata Letak Responsif CSS Grid & Praktik Web Modern',
    'Responsive CSS Grid & Modern Web Layout Practice',
    E'Lengkapi kemampuan Flexbox Anda dengan CSS Grid untuk membangun tata letak dua dimensi, galeri portofolio, dan halaman landing bisnis responsif.',
    E'Complement Flexbox with CSS Grid to build clean two-dimensional layouts, portfolio galleries, and responsive business landing pages.',
    'https://www.youtube.com/watch?v=ieTHC78giGQ',
    28,
    2
  ),
  (
    '44444444-4444-4444-8444-444444444414',
    '33333333-3333-4333-8333-333333333304',
    'Funnel Kampanye, SEO Dasar & Metrik Evaluasi',
    'Campaign Funnels, Basic SEO & Performance Metrics',
    E'Kenali tahapan perjalanan pelanggan (Awareness, Consideration, Conversion), dasar SEO on-page, dan cara membaca metrik CTR serta konversi kampanye.',
    E'Explore the digital marketing funnel (Awareness, Consideration, Conversion), on-page SEO fundamentals, and reading core CTR and conversion metrics.',
    'https://www.youtube.com/watch?v=uuffkKZxjvU',
    20,
    2
  ),
  (
    '44444444-4444-4444-8444-444444444415',
    '33333333-3333-4333-8333-333333333305',
    'Membangun Citra Profesional Dari Nol & Strategi Jejak Digital',
    'Building Your Professional Image From Zero & Digital Footprint',
    E'Pelajari langkah nyata membangun kepercayaan profesional melalui konsistensi portofolio, dokumentasi pembelajaran, dan jejaring karier yang sehat.',
    E'Learn actionable steps to build professional credibility through consistent portfolio updates, learning documentation, and healthy career networking.',
    'https://www.youtube.com/watch?v=KeNYO_00kao',
    18,
    2
  ),
  (
    '44444444-4444-4444-8444-444444444416',
    '33333333-3333-4333-8333-333333333306',
    'Positioning Diri & Menarik Klien Pertama Secara Profesional',
    'Positioning Yourself & Landing Your First Client Professionally',
    E'Pelajari cara mempresentasikan nilai layanan Anda, merapikan profil LinkedIn/portofolio, dan melakukan pendekatan profesional kepada calon klien pertama.',
    E'Learn how to communicate your service value clearly, polish your LinkedIn and portfolio presence, and pitch your first prospective clients ethically.',
    'https://www.youtube.com/watch?v=cu5HDWfuUcI',
    16,
    2
  )
ON CONFLICT (id) DO NOTHING;
