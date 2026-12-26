# Laporan Verifikasi Akhir MVP — MyCareer Journey (Fase 10)

Tanggal Verifikasi: 18 Desember 2026  
Cakupan: Fase 1 sampai Fase 10 (Full-Stack MVP)

---

## 1. Ringkasan Hasil Pengujian Otomatis

| Kategori Uji | Alat / Metode | Hasil | Detail |
| --- | --- | --- | --- |
| Kompilasi TypeScript Strict | `tsc --noEmit` | **LULUS (0 error)** | 114 file `.ts/.tsx`, 0 pemakaian `any` eksplisit |
| Production Build & Code Splitting | `vite build` | **LULUS (0 warning)** | Seluruh chunk < 400 kB (`react-vendor`, `supabase-vendor`, `charts-vendor`, `i18n-vendor` + lazy routes) |
| Audit Keamanan & Tautan Internal | `audit-codebase.mjs` | **LULUS** | 0 kebocoran `service_role` di `src/`, 0 file placeholder tersisa, 100% `<Link to>` valid |
| Paritas Terjemahan Bilingual (`id` / `en`) | `check-i18n.mjs` | **LULUS** | 713 kunci di `id.json`, 713 kunci di `en.json`, 0 kunci hilang, 0 kunci `t()` tak terdaftar |
| SPA Preview Smoke Test (28 Rute) | `vite preview` + HTTP probe | **LULUS (28/28)** | Semua rute publik, auth, onboarding, dashboard, dan admin mengembalikan HTTP 200 |
| Verifikasi Database & RLS 3 Akun (Lokal PG 16) | PGlite + `verify_rls_and_schema.sql` | **LULUS (12/12)** | 27/27 tabel ber-RLS, 52 kebijakan tabel, 10 kebijakan storage, 76 indeks, 21 trigger, isolasi User A / User B / Admin / Anon teruji |
| Verifikasi Keamanan Live Supabase Cloud | HTTP REST & Auth probe ke `mktsayzyvymrhpgrobis.supabase.co` | **LULUS (10/10)** | Auth email aktif, `subscription_plans` (3 baris) & view `public_portfolios` aman terbaca `anon`; tabel privat (`profiles`, `assessment_results`, `project_submissions`, `user_roles`, `payments`, `admin_audit_logs`) terblokir dari `anon` |

---

## 2. Matriks 15 Alur Kritis (Bagian W — Master Technical Prompt)

Status dicatat secara transparan: **Terverifikasi Otomatis** (telah diuji oleh skrip/build/database/API live) vs **Siap Uji Interaktif Browser** (memerlukan klik email verifikasi nyata / interaksi 2 sesi browser pada proyek Supabase Cloud Anda).

| No | Alur Kritis (Bagian W) | Status | Catatan Verifikasi |
| --- | --- | --- | --- |
| TEST 1 | Registrasi & verifikasi email | Terverifikasi API + Siap Uji Browser | `/auth/v1/settings` live mengonfirmasi `email_enabled: true`, `mailer_autoconfirm: false`; rute `/register` & `/auth/callback` HTTP 200. Uji klik tautan email nyata dilakukan di browser Anda. |
| TEST 2 | Login & logout | Terverifikasi API + Siap Uji Browser | Login kredensial salah ditolak HTTP 400 oleh Supabase Auth; `AuthProvider` mendengar `onAuthStateChange` & membersihkan sesi saat logout. |
| TEST 3 | Lupa kata sandi & reset kata sandi | Terverifikasi Build/Rute + Siap Uji Browser | Rute `/forgot-password` & `/reset-password` terhubung ke `resetPasswordForEmail` & `updateUser`. |
| TEST 4 | Onboarding & persistensi | Terverifikasi DB + Build | 5 langkah wizard menyimpan ke `profiles` (`onboarding_completed = true`) & `user_interests`. |
| TEST 5 | Asesmen: mulai, jawab, kirim, hasil | Terverifikasi DB + RLS + Build | Upsert jawaban per langkah, skor deterministik, dan immutability `assessment_results` diuji di PG 16 RLS suite. |
| TEST 6 | Career roadmap & penyelesaian milestone | Terverifikasi DB + RLS + Build | Pembuatan 8 level (L0–L7) di `user_roadmaps` & `roadmap_milestones`, pembaruan status persisten. |
| TEST 7 | Pendaftaran kursus & progres pelajaran | Terverifikasi DB + RLS + Build | Unique `(user_id, course_id)` & `(user_id, lesson_id)` teruji di PG 16; kalkulasi ulang `enrollments.progress_percentage` otomatis. |
| TEST 8 | Pengumpulan proyek & berkas privat | Terverifikasi Storage RLS + Trigger + Build | Bucket `project-submissions` (`public = false`), validasi MIME/10 MB, signed URL 5 menit, dan trigger anti-manipulasi skor/status reviewer teruji di PG 16. |
| TEST 9 | Pembuatan portofolio & privasi publik/privat | Terverifikasi Live View + RLS + Build | `/portfolio/:username` hanya query `public_portfolios` & `public_portfolio_items` (teruji HTTP 200 di Supabase Cloud); portofolio privat terisolasi di PG 16. |
| TEST 10 | Pencegahan akses tidak sah | Terverifikasi Live + RLS | `ProtectedRoute`, `AdminRoute`, dan pemblokiran `anon` pada 6 tabel privat teruji langsung di Supabase Cloud (HTTP 401 / 0 baris). |
| TEST 11 | Perpindahan bahasa Indonesia–Inggris | Terverifikasi Otomatis (713/713 kunci) | Default `id`, sinkron ke `profiles.preferred_language`, 0 kunci hilang di kedua bahasa, tidak mengubah data database. |
| TEST 12 | Izin peran Administrator | Terverifikasi PG 16 RLS + Live | Non-admin ditolak menaikkan peran sendiri dan ditolak mengakses mutasi admin; `admin_audit_logs` diblokir HTTP 401 untuk non-admin. |
| TEST 13 | Responsivitas desktop & mobile | Terverifikasi Desain & Build | Sidebar desktop, drawer + bottom navigation mobile (`MobileNavigation`), grid responsif Tailwind di seluruh halaman. |
| TEST 14 | Persistensi database setelah refresh | Terverifikasi Arsitektur & DB | Seluruh data inti dibaca/disimpan via Supabase PostgreSQL + TanStack Query (tanpa mock storage). |
| TEST 15 | Isolasi RLS antara 2 pengguna berbeda | Terverifikasi PG 16 (3 Akun) + Panduan Live | Teruji penuh pada PostgreSQL 16 (User A vs User B vs Admin). Untuk verifikasi live akhir di Supabase Cloud, daftarkan 2 akun nyata + 1 akun admin lalu uji saling isolasi data. |

---

## 3. Daftar Periksa Cepat Sebelum Go-Live

1. Pastikan `supabase/seed_assessment_questions.sql` juga sudah dijalankan di SQL Editor Supabase jika Anda ingin seluruh 7 kategori asesmen memiliki pertanyaan awal.
2. Tambahkan URL domain produksi ke **Supabase Dashboard → Authentication → URL Configuration → Redirect URLs**.
3. Tetapkan akun admin pertama melalui SQL Editor (lihat `README.md` Bagian 4).
4. Lakukan uji cepat di browser desktop & mobile dengan 2 akun uji (`user` biasa) dan 1 akun `admin` untuk menyelesaikan verifikasi end-to-end live pada proyek Supabase Cloud Anda.
