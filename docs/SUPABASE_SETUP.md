# Supabase Setup Guide – WeaveGen AI

This guide explains how to initialize the PostgreSQL schema, Row Level Security (RLS) policies, and Storage buckets for WeaveGen AI.

## 1. Environment Variables

- **Frontend (`frontend/.env`)** — safe public keys only:
  - `VITE_API_URL=http://localhost:8000`
  - `VITE_SUPABASE_URL=https://<your-project>.supabase.co`
  - `VITE_SUPABASE_ANON_KEY=<your-anon-key>`
- **Backend (`backend/.env`)** — secret keys, never exposed to the browser:
  - `SUPABASE_URL=https://<your-project>.supabase.co`
  - `SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>`
  - `SUPABASE_JWT_SECRET=<your-jwt-secret>`

## 2. Run SQL Migrations (Required Once)

Open your **Supabase Dashboard → SQL Editor** and run the three migration files in order:

1. `supabase/migrations/001_initial_schema.sql` — Creates all 15 tables, foreign keys, constraints, indexes, `updated_at` triggers, `handle_new_user()` profile auto-creation trigger, and `sync_post_likes_count()` trigger.
2. `supabase/migrations/002_rls_policies.sql` — Enables Row Level Security on all 15 tables, adds `public.is_admin()`, prevents client-side role escalation to `admin`, and restricts private designs/jobs/chats to their owners.
3. `supabase/migrations/003_storage.sql` — Configures the 4 storage buckets (`profile-images`, `reference-images`, `generated-designs`, `community-designs`) and per-user `<uid>/` folder policies on `storage.objects`.

## 3. Storage Buckets

| Bucket | Visibility | Purpose |
|---|---|---|
| `profile-images` | Public read | User profile avatars (`<uid>/...`) |
| `reference-images` | Private (signed URLs) | Optional uploaded reference patterns |
| `generated-designs` | Private (signed URLs) | cGAN outputs and edited design assets |
| `community-designs` | Public read | Designs explicitly shared to the Community feed |

## 4. Optional: Google OAuth & Admin Promotion

- **Google Auth**: In Supabase Dashboard → **Authentication → Providers → Google**, enable Google and paste your Google Cloud OAuth Client ID and Client Secret, with callback URL `https://<your-project>.supabase.co/auth/v1/callback`.
- **Creating an Admin User**: By design, RLS blocks users from setting their own role to `admin` from the browser. After signing up your admin account, promote it in the Supabase SQL Editor:
  ```sql
  UPDATE public.profiles
  SET role = 'admin', role_selected = TRUE
  WHERE email = 'your-admin-email@example.com';
  ```

## 5. Verify Connection

Start the backend and open:
`http://localhost:8000/api/health?check_db=true`

You should see `"supabase_configured": true` and `"database_schema_ready": true`.
