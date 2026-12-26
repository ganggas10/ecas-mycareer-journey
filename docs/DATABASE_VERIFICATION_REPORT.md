# MyCareer Journey — Database Verification Report

## 1. Environment & Connection Inspection

| Check | Result | Details |
|-------|--------|---------|
| Existing Supabase migrations inspected | Passed | Verified `0001`–`0005` and extended non-destructively with `0006` (Supabase best-practices hardening) |
| Live Remote Supabase `.env` credentials | **Connected (`mktsayzyvymrhpgrobis`)** | Live REST & Auth probes passed 10/10 (`subscription_plans` + `public_portfolios` readable by `anon`; private tables blocked); Supabase MCP OAuth hit hosted `Unrecognized client_id`, so final live SQL execution uses Supabase SQL Editor directly |
| Local PostgreSQL 16 Engine Verification | **Passed (13/13 Checks)** | Executed all 6 migrations (`0001`–`0006`), idempotent `seed.sql` + `seed_assessment_questions.sql`, and `supabase/tests/verify_rls_and_schema.sql` on real PostgreSQL 16 (PGlite) |

> **Important Honesty Notice**: All **13/13** multi-account RLS & security checks passed on real PostgreSQL 16 locally, and **10/10** live `anon` REST/Auth security checks passed on `mktsayzyvymrhpgrobis.supabase.co`. To finalize live cloud verification after running `0006` in your Supabase SQL Editor, execute `supabase/tests/verify_rls_and_schema.sql` directly in Supabase SQL Editor and test with 2 normal user accounts + 1 admin account.

---

## 2. Verified Schema Inventory (PostgreSQL 16 Run)

- **Public Tables Created**: `27` (26 required application tables + `admin_audit_logs`)
- **Public Tables with RLS Enabled**: `27 / 27` (`100%`)
- **Public RLS Policies Active**: `52`
- **Storage Buckets Configured**: `5` (`avatars`, `project-submissions` [private], `portfolio-assets`, `course-thumbnails`, `certificates` [private])
- **Storage RLS Policies Active**: `10`
- **Public Indexes Created**: `76`
- **Active Triggers**: `21`
- **Idempotent Seed Verification**: `supabase/seed.sql` and `supabase/seed_assessment_questions.sql` executed twice consecutively with zero duplicates (`3` subscription plans, `4` career paths, `6` courses, `6` modules, `6` lessons, `7` assessments, `8` questions, `18` options, `3` projects).

---

## 3. Bugs Caught & Fixed During Real PostgreSQL 16 Execution

1. **Column Shadowing Bug in `assessment_options` RLS Policy (Caught & Fixed)**:
   - Running `202612180002_rls_and_security.sql` on PostgreSQL 16 raised `ERROR 42883: operator does not exist: uuid = text` because `assessment_questions.question_id` (`TEXT`) shadowed `assessment_options.question_id` (`UUID`) inside the policy subquery.
   - Fixed by explicitly qualifying `WHERE q.id = public.assessment_options.question_id`.
2. **Core UUID Compatibility (`gen_random_uuid()`)**:
   - Removed unnecessary `CREATE EXTENSION "pgcrypto"` dependency since PostgreSQL 13+ (including Supabase PostgreSQL 15+) provides `gen_random_uuid()` natively in core.

---

## 4. Multi-Account Security & Constraint Checks Executed (`verify_rls_and_schema.sql`)

Executed inside a transactional PostgreSQL 16 test (`BEGIN; ... ROLLBACK;`) simulating **User A**, **User B**, **Admin**, and **Anon**:

| # | Test Case | Accounts Tested | Status (Local PG 16) |
|---|-----------|-----------------|----------------------|
| 1 | RLS enabled on every public table (27/27) | System catalog | PASS |
| 2 | All 5 storage buckets exist; `project-submissions` & `certificates` are `public = FALSE` | Storage catalog | PASS |
| 3 | `handle_new_user()` trigger auto-creates `profiles` + default `'user'` role on signup | User A, User B, Admin | PASS |
| 4 | User A sees only own profile; self-promotion to `'admin'` in `user_roles` blocked (`42501`) | User A | PASS |
| 5 | Duplicate course enrollment & duplicate lesson progress rejected (`23505`) | User A | PASS |
| 6 | Assessment attempt/answers work in-progress; completed `assessment_results` mutation blocked (`42501`) | User A | PASS |
| 7 | Project submission score/approval spoofing blocked (`42501`); forged paid `payments` insert blocked (`42501`) | User A | PASS |
| 8 | Cross-user RLS isolation (User B sees 0 of User A's attempts/results/submissions/private portfolio) + case-insensitive duplicate username & portfolio slug rejected (`23505`) | User A, User B | PASS |
| 9 | Published portfolio visible via `public_portfolios` to `anon`; direct `anon` query on `profiles` blocked (`42501`) | User A, Anon | PASS |
| 10 | Authorized Admin reads all user profiles and approves/scores project submissions | Admin | PASS |
| 11 | Admin audit log insertion works under Admin role | Admin | PASS |
| 12 | Private `project-submissions` storage isolation: User A reads own file, User B gets 0 rows, Admin can review | User A, User B, Admin | PASS |
| 13 | Supabase best-practices hardening: 0 deprecated `auth.role()` policies (`TO authenticated` + `(select auth.uid())`), `anon` blocked from `SECURITY DEFINER` functions (`is_admin`/`has_role`) and private tables (`user_roles`, `payments`) | System catalog, Anon | PASS |

---

## 5. How to Apply & Verify on Your Live Supabase Project

1. Open **Supabase Dashboard → SQL Editor** on your project (`mktsayzyvymrhpgrobis`).
2. Apply migrations in order (`0001` through `0006`) if setting up fresh — or if `0001`–`0005` are already applied, run only `supabase/migrations/202612180006_supabase_best_practices_hardening.sql` (100% non-destructive, preserves all existing data).
3. Run `supabase/seed.sql` and `supabase/seed_assessment_questions.sql` (both idempotent via `ON CONFLICT DO NOTHING`).
4. Run `supabase/tests/verify_rls_and_schema.sql` in the Supabase SQL Editor (it rolls back cleanly via `ROLLBACK;` leaving zero test residue) and verify live sign-in with two test user accounts and one admin account.
