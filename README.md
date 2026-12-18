# ABDALLA IBRAHIM SECONDARY SCHOOL — School Management System

A mobile-friendly React + Vite + Supabase starter implementation with five roles:
1. Admin
2. Student
3. Student Affairs
4. Financial
5. Teacher

## Included
- One login page using ID + password.
- Role-specific dashboards and navigation.
- Student Affairs student registration and automatic student IDs (`AISS` + two-digit admission year + sequence), e.g. `AISS26001`, `AISS26002`, `AISS27001`.
- Student accounts created by a Supabase Edge Function (service role key never goes into browser code).
- Attendance workflow for Student Affairs; teachers have no attendance menu or insert policy.
- Teacher marks entry, four exam stages and Admin publication workflow.
- Finance payments and expenses.
- Student promotion RPC: PASS (final average >= 50) advances F1→F2→F3→F4; F4 PASS graduates; FAIL repeats.
- Row Level Security policies and audit log table.

## 1. Configure the new Supabase project

Project URL:
`https://giomeiyglzaubkhppock.supabase.co`

In Supabase Dashboard:
1. Open **SQL Editor**.
2. Run the full contents of `supabase/schema.sql`.
3. Open **Project Settings → API** and copy the **Publishable key**.
4. Create a first Auth user under **Authentication → Users → Add user** with email `admin@aiss.school` and a strong password.
   - For the initial Admin, the login ID used in this app must be `admin`.
5. Copy the new user's UUID, then run this SQL after replacing the UUID:
   ```sql
   insert into public.profiles(id, login_id, full_name, role, active)
   values ('PASTE_AUTH_USER_UUID_HERE', 'admin', 'School Administrator', 'admin', true);
   ```
6. Do not expose the Supabase **service_role** key or secret key in frontend code.

## 2. Configure Edge Function

This function creates student and staff accounts securely.

Install Supabase CLI, log in, link the project, then set secrets and deploy:

```bash
supabase login
supabase link --project-ref giomeiyglzaubkhppock
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_SECRET
supabase functions deploy create-user
```

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to deployed Edge Functions. If your CLI prompts for additional configuration, follow the Supabase CLI prompt.

**Never put the service role key in `.env`, GitHub, or React code.**

## 3. Configure and run the website

Copy `.env.example` to `.env` and fill in the Publishable key:

```env
VITE_SUPABASE_URL=https://giomeiyglzaubkhppock.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Then run:

```bash
npm install
npm run dev
```

To build for deployment:

```bash
npm run build
```

The generated website is in `dist/`.

## 4. GitHub Pages / GitHub Actions

For GitHub Pages, set the repository Pages source to **GitHub Actions**. Add these repository Actions secrets:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

A workflow file is included at `.github/workflows/deploy.yml`. For a custom repository base path, Vite's base path may need to match the repository name. For Cloudflare Pages or another static host, use `npm run build` and publish `dist/`.

## Important setup notes / current scope

- The first Admin profile must be bootstrapped manually as described above.
- The app's ID login maps IDs to internal email aliases ending in `@aiss.school`; users should always enter their ID, not the alias.
- Student Affairs creates student IDs and passwords. IDs are permanent and are not changed during promotion.
- Teacher marks entry is limited to the teacher's assigned class and subject. Admin must create teacher assignments for each teacher/class/subject in `teacher_assignments` before teachers can enter marks.
- The current schema stores raw stage marks. The intended subject calculations are:
  - Midterm total = First Monthly (20) + Midterm Exam (80) = 100.
  - Final total = Second Monthly (20) + Final Exam (80) = 100.
  - Final average = (Midterm total + Final total) / 2.
  - PASS if final average >= 50.
- Admin publication calculates each subject's Midterm Total (First Monthly 20 + Midterm Exam 80), Final Total (Second Monthly 20 + Final Exam 80), and subject Final Average (the two totals divided by 2). Promotion averages the published subject final averages for each student.
- Do not use the promotion action on live data until the school has checked all published final averages and completed a backup.
- Financial fee amounts and student fee assessments must be configured by the school; this package does not invent a fee schedule.
- Student ID sequence is generated atomically in the database and is unique per admission year.
- Supabase Auth email confirmation should be disabled for this internal ID/password account workflow, or users must be confirmed by the Edge Function (it currently creates accounts with `email_confirm: true`).
- Review RLS policies and test each role with separate test accounts before uploading real student data.

## Suggested first test
1. Create and bootstrap the first Admin.
2. Deploy the Edge Function.
3. Log in as Admin and create Student Affairs, Financial and Teacher accounts.
4. Log in as Student Affairs and register a test student; verify the ID format.
5. Create teacher assignments and test marks entry.
6. Enter test attendance as Student Affairs.
7. Test finance payment entry.
8. Test result publication and promotion only with test records.
