# MyCareer Journey — Full-Stack MVP

> **Tagline:** *"Start From Zero. Grow Into Someone."*  
> **Visi Produk:** *"Ubah potensi menjadi keterampilan, keterampilan menjadi pengalaman, pengalaman menjadi peluang, dan peluang menjadi penghasilan."*

Platform pengembangan diri dan karier terintegrasi berbasis **React + TypeScript + Vite + Tailwind CSS + Supabase (Auth, PostgreSQL, Storage, Row Level Security)** dengan dukungan dwibahasa penuh (**Bahasa Indonesia** sebagai bahasa utama dan **English**).

---

## 1. Fitur Utama MVP

- **Website Publik (`/`, `/about`, `/features`, `/pricing`, `/contact`)**: Landing page 7 langkah, profil platform, fitur, paket langganan live dari Supabase (`subscription_plans`), dan kontak.
- **Autentikasi Supabase (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`)**: Pendaftaran, verifikasi email, login, logout, reset kata sandi, proteksi rute (`ProtectedRoute`, `AdminRoute`), serta inisialisasi profil otomatis via trigger PostgreSQL.
- **Onboarding Multi-Langkah (`/onboarding`)**: Wizard 5 langkah tervalidasi Zod (informasi pribadi, pengalaman, minat, tujuan, preferensi belajar).
- **Pusat Asesmen (`/dashboard/assessment/*`)**: 7 kategori asesmen non-diagnostik dengan penyimpanan jawaban real-time, skor deterministik, visualisasi grafik (`Recharts`), kekuatan, area pengembangan, dan rekomendasi jalur karier.
- **User Dashboard & Career Roadmap (`/dashboard`, `/dashboard/roadmap`)**: 12 widget berbasis data real Supabase tanpa statistik palsu, serta roadmap 8 level (**LEVEL 0 – LEVEL 7**) yang persisten.
- **Pusat Belajar (`/dashboard/learning`, `/dashboard/courses/:courseId`, `/dashboard/lessons/:lessonId`)**: Katalog 6 kursus demo bilingual, pencarian/filter, pendaftaran anti-duplikasi, pelacakan progres pelajaran (`lesson_progress`), dan tombol *Lanjutkan Pelajaran*.
- **Lab Praktik (`/dashboard/projects`, `/dashboard/projects/:projectId`, `/dashboard/projects/:projectId/submit`)**: Katalog proyek simulasi vs nyata, unggah berkas privat ke bucket `project-submissions` dengan signed URL berjangka pendek, umpan balik reviewer, dan promosi proyek yang disetujui ke portofolio.
- **Portfolio Builder & Public Portfolio (`/dashboard/portfolio`, `/portfolio/:username`)**: Editor portofolio dengan 4 preset tema, unggah aset ke `portfolio-assets`, galeri sertifikat terverifikasi, kontrol privasi ketat (`is_public`), ekspor cetak/PDF, serta halaman publik yang hanya membaca view aman `public_portfolios` & `public_portfolio_items`.
- **Career Center & Komunitas MVP (`/dashboard/career`, `/dashboard/community`)**: Panduan CV, kerangka wawancara STAR, katalog jalur karier, pedoman komunitas, dan placeholder transparan untuk modul bursa kerja & mentorship lanjutan.
- **Panel Administrator (`/admin`, `/admin/users`, `/admin/courses`, `/admin/assessments`, `/admin/projects`)**: Analitik platform live, manajemen pengguna/peran/moderasi portofolio, CRUD kursus/modul/pelajaran & penerbitan sertifikat terverifikasi, CRUD asesmen/pertanyaan/opsi, CRUD proyek & review pengumpulan siswa, serta pencatatan `admin_audit_logs`.

---

## 2. Arsitektur & Teknologi

| Lapisan | Teknologi |
| --- | --- |
| Frontend | React 19, TypeScript (strict), Vite 6, Tailwind CSS, shadcn/ui (Radix), Lucide React |
| Routing & State | React Router v7 (lazy routes), TanStack Query v5 |
| Form & Validasi | React Hook Form, Zod |
| Visualisasi | Recharts |
| Internasionalisasi | `i18next` + `react-i18next` (`id` default, `en` sekunder — 713 kunci selaras) |
| Backend & Database | Supabase Auth, Supabase PostgreSQL (27 tabel + 2 view publik), Row Level Security (52 kebijakan tabel + 10 kebijakan storage) |
| Storage | Supabase Storage (5 bucket: `avatars`, `project-submissions` [privat], `portfolio-assets`, `course-thumbnails`, `certificates` [privat]) |

---

## 3. Variabel Lingkungan (`.env`)

Salin `.env.example` menjadi `.env` dan isi nilai dari **Supabase Dashboard → Project Settings → API**:

```env
# Public Anon / Publishable Key SAJA — JANGAN PERNAH menyimpan service_role key di frontend!
VITE_SUPABASE_URL="https://<project-ref>.supabase.co"
VITE_SUPABASE_ANON_KEY="<supabase-anon-atau-publishable-key>"

# URL publik aplikasi untuk tautan verifikasi email & reset kata sandi
VITE_APP_URL="http://localhost:5173"
```

---

## 4. Setup Database Supabase (PostgreSQL)

Jalankan berkas SQL berikut secara berurutan di **Supabase Dashboard → SQL Editor**:

1. `supabase/migrations/202612180001_initial_schema.sql` — 27 tabel inti, relasi FK, constraint, trigger `handle_new_user`.
2. `supabase/migrations/202612180002_rls_and_security.sql` — RLS semua tabel, fungsi `has_role` & `is_admin` non-rekursif, view publik `public_portfolios` & `public_portfolio_items`.
3. `supabase/migrations/202612180003_storage_buckets.sql` — 5 bucket Storage & 10 kebijakan akses folder berbasis `auth.uid()`.
4. `supabase/migrations/202612180004_timestamps_indexes_constraints.sql` — indeks performa (76 indeks), trigger `updated_at`, keunikan case-insensitive `username` & `public_slug`.
5. `supabase/migrations/202612180005_rls_hardening_and_protections.sql` — immutability `assessment_results`, proteksi kolom reviewer pada `project_submissions`, pembatasan akses `anon` ke tabel privat.
6. `supabase/migrations/202612180006_supabase_best_practices_hardening.sql` — mengganti `auth.role()` deprecated menjadi `TO authenticated` + `(select auth.uid())`, mencabut `EXECUTE` dari `PUBLIC`/`anon` pada fungsi `SECURITY DEFINER`, serta mengunci penuh tabel privat dari `anon`.
7. `supabase/migrations/202612280001_xp_rewards_and_withdrawals.sql` — sistem XP, kurs penukaran IDR, & pencairan dana.
8. `supabase/migrations/202612280002_profile_photo_management.sql` — manajemen foto profil.
9. `supabase/migrations/202612280003_advanced_account_settings.sql` — pengaturan akun lanjutan, aktivitas login, & tiket bantuan.
10. `supabase/migrations/202612290001_company_role_and_career_ecosystem.sql` — role `company`, verifikasi perusahaan, lowongan terverifikasi, ATS pelamar, Talent Discovery (`open_to_work`), proyek nyata perusahaan, laporan keamanan, & RPC aman.
11. `supabase/migrations/202612290002_single_role_per_account.sql` — aturan ketat 1 akun hanya memiliki 1 role (`UNIQUE (user_id)`), deduplikasi role lama, & RPC `admin_set_user_role`.
12. `supabase/migrations/202612290003_complete_platform_ecosystem.sql` — melengkapi seluruh ekosistem Admin, Perusahaan, dan User (analitik pertumbuhan, status `needs_revision`, wawancara, favorit kandidat, saved jobs, aturan rekomendasi karier, template roadmap, kuis kursus, komunitas & mentor aktif, serta artikel karier).
13. `supabase/migrations/202612290004_seasonal_effects_settings.sql` — pengaturan global efek musiman (Natal & Tahun Baru) yang dikontrol oleh Admin.
14. `supabase/migrations/202612290005_seasonal_special_effects_upgrade.sql` — tambahan kristal salju 6 cabang, pohon Natal, Sinterklas, banner Tahun Baru kustom, serta kontrol intensitas lanjutan.
15. `supabase/migrations/202612290006_auth_bot_protection.sql` — proteksi anti-bot sisi server (`auth_security_events`, `check_auth_bot_guard`, `report_auth_bot_block`) untuk Login, Register, dan Lupa Kata Sandi.
16. `supabase/migrations/202612300001_digital_certificates_and_realtime_chat.sql` — sertifikat digital terverifikasi QR publik (`claim_course_certificate`, `public_verify_certificate`, `admin_manage_certificate`) dan chat real-time Rekrutmen & Mentoring (`chat_threads`, `chat_messages`, Supabase Realtime).
17. `supabase/migrations/202612300002_assessment_digital_certificates.sql` — dukungan kolom asesmen & skor pada tabel sertifikat digital.
18. `supabase/migrations/202612300003_course_assessment_certification_flow.sql` — pemisahan **Asesmen Dasar (`basic`)** vs **Asesmen Materi (`course`)**, trigger penguncian prasyarat tonton video/materi Pusat Belajar, passing grade, serta penerbitan sertifikat otomatis saat lulus (`issue_course_assessment_certificate`).
19. `supabase/migrations/202612310001_career_suite_cv_calendar_security_streak.sql` — **ATS CV Builder** (`user_resumes` + `/cv/:token`), sertifikat QR di Portofolio Publik, **Kalender Karier** (`user_calendar_events`), **Monitor Anti-Bot & Inbox Kontak Admin** (`contact_messages`), serta **Daily Learning Streak & Misi Mingguan** (`user_learning_streaks`, `weekly_quest_claims`).
20. `supabase/seed.sql` — data demo bilingual (3 paket langganan, 4 jalur karier, 6 kursus demo, 7 asesmen, 3 proyek simulasi).
13. *(Opsional direkomendasikan)* `supabase/seed_assessment_questions.sql` — pertanyaan & opsi skor tambahan untuk seluruh 7 kategori asesmen.

### Menetapkan Akun Admin Pertama (Aman dari SQL Editor)
Pengguna tidak pernah dapat mempromosikan dirinya sendiri menjadi admin dari aplikasi. Untuk menetapkan akun admin pertama setelah mendaftar dan memverifikasi email, jalankan SQL berikut di **Supabase SQL Editor**:

```sql
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'
FROM auth.users
WHERE email = 'ganggasyr@gmail.com'
ON CONFLICT (user_id) DO UPDATE SET role = 'admin';
```

---

## 5. Menjalankan Aplikasi Secara Lokal

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan (http://localhost:5173)
npm run dev

# 3. Build produksi (TypeScript check + Vite bundle)
npm run build

# 4. Pratinjau build produksi secara lokal
npm run preview
```

*(Di Windows PowerShell dengan kebijakan eksekusi ketat, gunakan `npm.cmd install`, `npm.cmd run dev`, `npm.cmd run build`.)*

---

## 6. Panduan Deployment Produksi

### A. Konfigurasi Supabase Auth Redirect URLs
Buka **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL**: `https://domain-produksi-anda.com`
- **Redirect URLs**:
  - `https://domain-produksi-anda.com/auth/callback`
  - `https://domain-produksi-anda.com/reset-password`
  - `http://localhost:5173/auth/callback` *(untuk pengembangan lokal)*

### B. Deploy ke Vercel
1. Hubungkan repositori ke **Vercel** (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
2. Tambahkan Environment Variables di Vercel:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_APP_URL` = `https://domain-produksi-anda.com`
3. Berkas `vercel.json` sudah disertakan agar seluruh rute SPA (`/dashboard/*`, `/portfolio/:username`, `/admin/*`) tidak mengembalikan 404 saat di-refresh.

### C. Deploy ke Netlify
1. Hubungkan repositori ke **Netlify** (Build Command: `npm run build`, Publish Directory: `dist`).
2. Tambahkan 3 Environment Variables yang sama di Netlify Site Configuration.
3. Berkas `public/_redirects` sudah disertakan untuk fallback SPA.

---

## 7. Dokumentasi Tambahan

- Arsitektur Database: `docs/DATABASE_ARCHITECTURE.md`
- Laporan Verifikasi Database & RLS: `docs/DATABASE_VERIFICATION_REPORT.md`
- Laporan Verifikasi MVP Lengkap (Fase 10): `docs/MVP_VERIFICATION_REPORT.md`
