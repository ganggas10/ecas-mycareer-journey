# Laporan Audit Quality Assurance (QA) & Pengujian Fungsional — MyCareer Journey

Tanggal Audit: 28 Desember 2026  
Lingkungan Diuji:
- **Live Supabase Cloud**: `https://mktsayzyvymrhpgrobis.supabase.co`
- **Database Engine**: PostgreSQL 16 (PGlite) + Live Supabase SQL Editor (`verify_rls_and_schema.sql`)
- **Production Build**: Vite 6.4.6 + TypeScript Strict (`tsc --noEmit`) + `vite preview`
- **Live Chrome DevTools Automation**: **Terkendala** (`DevToolsActivePort` ENOENT — Chrome remote debugging tidak aktif karena pengguna menjalankan aplikasi di Microsoft Edge). Sesuai aturan kejujuran QA, seluruh tes yang membutuhkan interaksi klik langsung di browser ditandai secara transparan sebagai **NOT EXECUTED (Browser DevTools Terkendala)** dan **tidak** diklaim PASS.

---

## 1. Masalah Kritis & Prioritas Tinggi yang Ditemukan dan SUDAH DIPERBAIKI

| ID | Prioritas | Masalah Ditemukan | Penyebab Akar | Perbaikan yang Diterapkan & Diverifikasi |
| --- | --- | --- | --- | --- |
| **QA-01** | **HIGH** | Metrik Dasbor (`/dashboard`) menampilkan data lama (*stale*) selama 60 detik setelah mendaftar kursus, menyelesaikan pelajaran, mengirim proyek, menyelesaikan asesmen, atau mengubah portofolio. | `useCourses.ts`, `useProjects.ts`, dan `usePortfolio.ts` menginvalidasi queryKey `["dashboard-summary", userId]`, sedangkan `useDashboard.ts` menggunakan `["dashboard", userId]`. `useSubmitAssessment` dan `useCompleteOnboarding` belum menginvalidasi `["dashboard", userId]`. | Menyamakan seluruh invalidasi menjadi `["dashboard", userId]` pada `useCourses.ts`, `useProjects.ts`, `usePortfolio.ts`, `useAssessment.ts`, dan `useProfile.ts`. Build & verifikasi lulus. |
| **QA-02** | **HIGH** | Risiko kebocoran cache antar-akun di memori browser saat pengguna logout dan akun lain login tanpa refresh halaman. | `AuthContext.tsx` belum memanggil `queryClient.clear()` saat `signOut()` atau event `SIGNED_OUT`. | Menambahkan `queryClient.clear()` pada `signOut()` dan listener `SIGNED_OUT` di `src/hooks/AuthContext.tsx`. |
| **QA-03** | **HIGH** | Sesi JWT kedaluwarsa (*expired/revoked*) tidak langsung terdeteksi pada muatan awal karena `AuthContext` hanya membaca `getSession()` lokal. | `supabase.auth.getSession()` hanya membaca cache token lokal tanpa memvalidasi ke server Auth. | Menambahkan verifikasi server-side `supabase.auth.getUser()` di `AuthContext.tsx`; bila token kedaluwarsa/tidak valid, sesi lokal dibersihkan, cache dikosongkan, dan `ProtectedRoute` langsung mengarahkan ke `/login`. |
| **QA-04** | **MEDIUM** | Permintaan jaringan `notifications` tidak perlu terjadi saat pengguna sudah login namun berada di halaman publik (`/`, `/about`, `/features`, `/pricing`). | `Header.tsx` memanggil `useNotifications()` tanpa memeriksa `variant === "dashboard"`. | Menambahkan parameter `enabled` di `useNotifications(enabled)` dan memanggil `useNotifications(variant === "dashboard")` di `Header.tsx`. |
| **QA-05** | **HIGH** *(Fixed earlier during live probe)* | Pengunjung tanpa login (`anon`) menerima HTTP 401 pada `/pricing` (`subscription_plans`) setelah fungsi `is_admin()` dikunci dari `anon`. | Kebijakan `SELECT` pada `subscription_plans` dan beberapa kebijakan `storage.objects` mengevaluasi `OR is_admin()` untuk peran `anon`. | Memisahkan kebijakan `TO anon, authenticated` vs `TO authenticated` di Migrasi `0006` — terverifikasi live 10/10 PASS. |

---

## 2. Matriks Hasil Pengujian QA (Faktual & Transparan)

| Kategori | Nama Pengujian | Hasil yang Diharapkan | Hasil Aktual (Dieksekusi) | Status |
| --- | --- | --- | --- | --- |
| **AUTH** | Pengaturan Email Signup & Verifikasi Live | Signup email aktif dan konfirmasi email wajib (`mailer_autoconfirm=false`) | Live `GET /auth/v1/settings` mengembalikan HTTP 200, `email=true`, `mailer_autoconfirm=false` | **PASS** |
| **AUTH** | Penolakan Kredensial Login Salah | Kredensial tidak valid ditolak oleh Supabase Auth | Live `POST /auth/v1/token` menolak dengan HTTP 400 (`Invalid login credentials`) | **PASS** |
| **AUTH** | Penolakan Sesi / JWT Kedaluwarsa | Token kedaluwarsa ditolak server Auth & REST API, dan `AuthContext` membersihkan sesi | Live `/auth/v1/user` mengembalikan HTTP 403 & `/rest/v1/profiles` HTTP 401; `AuthContext` diperbaiki memanggil `getUser()` + `queryClient.clear()` | **PASS** |
| **AUTH** | Alur Klik Email Verifikasi, Logout & Reset Password di Browser | Klik tautan email nyata, login, logout, dan reset password berjalan mulus | Kode rute `/register`, `/auth/callback`, `/forgot-password`, `/reset-password` lulus build & HTTP 200 preview, namun klik tautan email nyata di inbox belum dieksekusi otomatis karena Chrome DevTools tidak terhubung | **BLOCKED (Manual Browser Needed)** |
| **DATABASE** | Pembuatan Profil Otomatis, Update, Kepemilikan & Isolasi RLS 3 Akun | Trigger signup membuat profil + peran `user`; User B tidak dapat melihat data User A; duplikat username/slug ditolak | Lulus **13/13** pada PostgreSQL 16 (`verify_rls_and_schema.sql`) **dan** lulus di Live Supabase SQL Editor (`Success. No rows returned`); 18/18 tabel privat mengembalikan HTTP 401/403 untuk `anon` | **PASS** |
| **ASSESSMENT** | Mulai Asesmen, Jawab Pertanyaan, Simpan, Kirim, Skor Deterministik & Immutability | Semua 7 asesmen memiliki 5 pertanyaan (35 total); hasil tersimpan permanen dan tidak bisa dimodifikasi user biasa | Diuji penuh pada PostgreSQL 16 (start attempt, insert/update answer, complete attempt, insert result, block UPDATE `42501`); 7×5=35 pertanyaan & 91 opsi terverifikasi idempoten | **PASS** |
| **LEARNING** | Pendaftaran Unik, Pelajaran Video & Progres Penyelesaian | Mencegah pendaftaran/progres ganda; 12/12 pelajaran memiliki video YouTube valid & progres terhitung ulang otomatis | Diuji constraint unik pada PostgreSQL 16; 12/12 URL YouTube terverifikasi aktif via YouTube oEmbed HTTP 200; invalidasi cache dasbor diperbaiki (`QA-01`) | **PASS** |
| **PROJECT** | Pengumpulan Proyek, Pembatasan Berkas Privat & Review Admin | Bucket `project-submissions` privat; user tidak dapat memalsukan skor/approval; admin dapat review & mencatat audit log | Lulus uji isolasi Storage RLS (User A / User B / Admin) & trigger proteksi skor pada PG 16 + Live SQL Editor; live `GET /storage/v1/object/public/project-submissions/test.pdf` ditolak HTTP 400 | **PASS** |
| **PORTFOLIO** | Pembuatan Portofolio, Publikasi & Proteksi Privasi View Publik | Portofolio privat tersembunyi; `/portfolio/:username` hanya menampilkan kolom publik dan tidak pernah membocorkan `user_id` / email login | Live `GET /rest/v1/public_portfolios?select=user_id` ditolak HTTP 400; kolom aman mengembalikan HTTP 200; batas privat/publik teruji di PG 16 & Live SQL Editor | **PASS** |
| **ADMIN** | Penolakan Akses Non-Admin & Otorisasi Admin | Pengguna biasa ditolak promosi diri dan ditolak mengakses mutasi admin; admin dapat membaca profil, review proyek, & menulis audit log | Lulus penuh pada PG 16 & Live SQL Editor (`user_roles` self-promotion blocked `42501`, `admin_audit_logs` HTTP 401 untuk `anon`, admin review & audit log berhasil) | **PASS** |
| **LANGUAGE** | Perpindahan Bahasa Indonesia ↔ Inggris | Seluruh kunci terjemahan selaras 100% tanpa kunci hilang atau teks rusak | `check-i18n.mjs`: **745 kunci di `id.json`**, **745 kunci di `en.json`**, **0 kunci hilang**, **0 kunci `t()` statis tak terdaftar** | **PASS (Static) / Manual Toggle Check** |
| **RESPONSIVENESS** | Tampilan Desktop (1440px), Tablet (768px) & Mobile (390px) | Tidak ada overflow horizontal; sidebar, drawer, dan bottom nav berfungsi rapi | Audit kelas responsif Tailwind & build CSS lulus, namun pengukuran live viewport di Chrome tidak dapat dijalankan karena Chrome remote debugging tidak aktif | **BLOCKED (Manual Browser Needed)** |
| **PERFORMANCE & HEALTH** | Permintaan Tidak Perlu, Tautan Rusak, Build & Loading/Error States | 0 error TypeScript, 0 warning bundle >500 kB, 0 tautan internal rusak, 28/28 rute HTTP 200, skeleton & error state tersedia | `tsc --noEmit && vite build` lulus (0 error, 0 warning); `audit-codebase.mjs` (115 file, 0 `any`, 0 `service_role`, 0 broken links); `smoke-preview.mjs` (**28/28 rute HTTP 200**); bug `QA-01` & `QA-04` diperbaiki | **PASS (Build/Static) / Live Console Manual Check** |

---

## 3. Rekomendasi Uji Manual 3 Menit di Browser Edge Anda

Karena otomatisasi Chrome DevTools tidak dapat terhubung (`DevToolsActivePort` tidak aktif di mesin ini), lakukan 4 pengecekan singkat berikut langsung di tab **Microsoft Edge (`localhost:5173`)** yang sudah terbuka:
1. Tekan **F12 → Console & Network**, lalu klik **Asesmen**, **Pusat Belajar → Pelajaran**, **Lab Praktik**, **Portofolio**, dan **Dasbor** untuk memastikan **0 error merah** di Console dan seluruh video YouTube diputar mulus.
2. Klik pengalih bahasa **ID ↔ EN** di kanan atas dan pastikan seluruh menu serta judul berpindah bahasa tanpa mereset data.
3. Di **F12 → Toggle Device Emulation (`Ctrl+Shift+M`)**, uji ukuran **390×844 (Mobile)** dan **768×1024 (Tablet)** untuk memastikan tidak ada scroll horizontal dan navigasi mobile drawer / bottom nav berjalan nyaman.
4. Uji **Logout → Login ulang** serta buka URL `/admin` dengan akun non-admin untuk melihat langsung pesan penolakan akses (*Akses ditolak*).
