# MyCareer Journey — PostgreSQL Database Architecture & Relationship Documentation

## 1. Architecture Overview

- **Engine**: Supabase PostgreSQL 15+ (verified locally on PostgreSQL 16 via PGlite).
- **Primary Keys**: UUID (`gen_random_uuid()`, native PostgreSQL 13+ core).
- **Timestamps**: `TIMESTAMPTZ` (`created_at` and `updated_at` maintained by reusable `public.set_updated_at()` triggers).
- **Security**: Row Level Security (RLS) enabled on **27 / 27** public tables + `storage.objects`, backed by non-recursive `SECURITY DEFINER` role helpers (`public.has_role`, `public.is_admin` with fixed `SET search_path = public`).
- **Privacy**: Public portfolios are served exclusively through controlled views (`public.public_portfolios`, `public.public_portfolio_items`) while `anon` direct access to private base tables is revoked.

---

## 2. Entity Relationship Diagram

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : "1:1 (CASCADE)"
  AUTH_USERS ||--o{ USER_ROLES : "1:N (CASCADE)"
  AUTH_USERS ||--o{ USER_INTERESTS : "1:N (CASCADE)"
  AUTH_USERS ||--o{ ASSESSMENT_ATTEMPTS : "1:N (CASCADE)"
  ASSESSMENTS ||--o{ ASSESSMENT_QUESTIONS : "1:N (CASCADE)"
  ASSESSMENT_QUESTIONS ||--o{ ASSESSMENT_OPTIONS : "1:N (CASCADE)"
  ASSESSMENT_ATTEMPTS ||--o{ ASSESSMENT_ANSWERS : "1:N (CASCADE)"
  ASSESSMENT_ATTEMPTS ||--|| ASSESSMENT_RESULTS : "1:1 per completed attempt"
  AUTH_USERS ||--o{ USER_ROADMAPS : "1:N (CASCADE)"
  CAREER_PATHS ||--o{ USER_ROADMAPS : "1:N (SET NULL)"
  USER_ROADMAPS ||--o{ ROADMAP_MILESTONES : "1:N (CASCADE)"
  COURSES ||--o{ COURSE_MODULES : "1:N (CASCADE)"
  COURSE_MODULES ||--o{ LESSONS : "1:N (CASCADE)"
  AUTH_USERS ||--o{ ENROLLMENTS : "1:N (UNIQUE user+course)"
  COURSES ||--o{ ENROLLMENTS : "1:N (CASCADE)"
  AUTH_USERS ||--o{ LESSON_PROGRESS : "1:N (UNIQUE user+lesson)"
  LESSONS ||--o{ LESSON_PROGRESS : "1:N (CASCADE)"
  PROJECTS ||--o{ PROJECT_SUBMISSIONS : "1:N (CASCADE)"
  AUTH_USERS ||--o{ PROJECT_SUBMISSIONS : "1:N (CASCADE)"
  AUTH_USERS ||--|| PORTFOLIO_PROFILES : "1:1 (UNIQUE user+slug)"
  PORTFOLIO_PROFILES ||--o{ PORTFOLIO_ITEMS : "1:N (CASCADE)"
  AUTH_USERS ||--o{ CERTIFICATES : "1:N (UNIQUE user+course)"
  AUTH_USERS ||--o{ NOTIFICATIONS : "1:N (CASCADE)"
  SUBSCRIPTION_PLANS ||--o{ USER_SUBSCRIPTIONS : "1:N (RESTRICT)"
  AUTH_USERS ||--o{ USER_SUBSCRIPTIONS : "1:N (CASCADE)"
  USER_SUBSCRIPTIONS ||--o{ PAYMENTS : "1:N (SET NULL)"
  AUTH_USERS ||--o{ ADMIN_AUDIT_LOGS : "1:N (CASCADE)"
```

---

## 3. Migration Sequence (Incremental & Non-Destructive)

| Order | Migration File | Purpose |
|-------|----------------|---------|
| 1 | `supabase/migrations/202612180001_initial_schema.sql` | Creates 26 core tables + `admin_audit_logs`, UUID PKs, FKs, `CHECK` constraints, `set_updated_at()`, and `on_auth_user_created` profile/role trigger |
| 2 | `supabase/migrations/202612180002_rls_and_security.sql` | Enables RLS on all 27 tables, defines `has_role` & `is_admin`, creates 50+ granular policies, and defines `public_portfolios` / `public_portfolio_items` views |
| 3 | `supabase/migrations/202612180003_storage_buckets.sql` | Creates 5 storage buckets (`avatars`, `project-submissions`, `portfolio-assets`, `course-thumbnails`, `certificates`) and 10 bucket-scoped storage RLS policies |
| 4 | `supabase/migrations/202612180004_timestamps_indexes_constraints.sql` | Adds missing `created_at`/`updated_at` columns, wires reusable `updated_at` triggers across all mutable tables, adds case-insensitive unique username/slug indexes and FK indexes |
| 5 | `supabase/migrations/202612180005_rls_hardening_and_protections.sql` | Adds in-progress answer update policy, `assessment_results` immutability trigger/revokes, `project_submissions` reviewer-field protection trigger, and revokes `anon` direct access to private base tables |
| Seed | `supabase/seed.sql` | Idempotent bilingual (ID + EN) demo data: 3 plans, 4 career paths, 6 demo courses/modules/lessons, 7 assessments, and 3 simulation projects |

---

## 4. Referential Integrity & Uniqueness Guarantees

| Constraint | Table(s) | Rule |
|------------|----------|------|
| One profile per auth user | `profiles` | `id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE` |
| Unique usernames (case-insensitive) | `profiles` | `UNIQUE(username)` + `idx_profiles_username_lower_unique` |
| Unique portfolio slugs (case-insensitive) | `portfolio_profiles` | `UNIQUE(public_slug)` + `idx_portfolio_profiles_slug_lower_unique` |
| One portfolio per user | `portfolio_profiles` | `UNIQUE(user_id)` |
| No duplicate course enrollment | `enrollments` | `UNIQUE(user_id, course_id)` |
| No duplicate lesson progress | `lesson_progress` | `UNIQUE(user_id, lesson_id)` |
| One result per completed attempt | `assessment_results` | `UNIQUE(attempt_id)` |
| One certificate per user & course | `certificates` | `UNIQUE(user_id, course_id)` + `UNIQUE(certificate_number)` + `UNIQUE(verification_code)` |
| Preserve subscriptions if plan referenced | `user_subscriptions` | `plan_id REFERENCES subscription_plans(id) ON DELETE RESTRICT` |
| Preserve payment records if subscription changes | `payments` | `subscription_id REFERENCES user_subscriptions(id) ON DELETE SET NULL` |

---

## 5. Triggers & Security Functions

- **`public.set_updated_at()`**: Automatically updates `updated_at` on `UPDATE` across 17 mutable tables.
- **`public.handle_new_user()`** (`SECURITY DEFINER`, `SET search_path = public`): Triggered on `AFTER INSERT ON auth.users`; safely initializes `profiles` and assigns default `'user'` role in `user_roles`.
- **`public.has_role(_user_id, _role)` / `public.is_admin(_user_id)`** (`SECURITY DEFINER`, `SET search_path = public`): Non-recursive role helpers preventing RLS recursion loops.
- **`public.prevent_assessment_result_tampering()`**: Blocks non-admin `UPDATE`/`DELETE` on `assessment_results` (`ERRCODE 42501`).
- **`public.protect_submission_review_fields()`**: Blocks non-reviewers from altering `score`, `feedback`, `reviewed_at`, or promoting `status` to `'under_review'`/`'approved'`.

---

## 6. Storage Buckets Policy Matrix

| Bucket | Public | Size Limit | Allowed MIME Types | Access Rule |
|--------|--------|------------|--------------------|-------------|
| `avatars` | Yes | 2 MB | JPEG, PNG, WEBP | Public read; owner writes inside `{auth.uid()}/` |
| `project-submissions` | **No (Private)** | 10 MB | PDF, JPEG, PNG, WEBP, ZIP | Owner upload/read in `{auth.uid()}/`; Admin & Mentor read |
| `portfolio-assets` | Yes | 5 MB | JPEG, PNG, WEBP, PDF | Public read; owner writes inside `{auth.uid()}/` |
| `course-thumbnails` | Yes | 3 MB | JPEG, PNG, WEBP | Public read; Admin & Instructor write |
| `certificates` | **No (Private)** | 5 MB | PDF, PNG | Owner & Admin read; Admin write |
