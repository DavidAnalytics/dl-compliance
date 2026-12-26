# DL People & Compliance — Developer Reference

Technical handover documentation for DL Business Systems Ltd's in-house HR and sponsor-licence compliance platform. For the business-level overview of what each feature does, see `DOCUMENTATION.md`. This file is the engineering reference: architecture, data model, functions, jobs, and how to work on the codebase.

**Last updated: 26 December 2026.**

> **Keeping this current (team convention).** Every change must be captured in GitHub:
> - Schema changes go in a new numbered migration under `supabase/migrations/` (never edit an applied migration).
> - Edge function changes are committed as source under `supabase/functions/<name>/index.ts` to match what is deployed.
> - User-facing or architectural changes are reflected in this file and, where relevant, `DOCUMENTATION.md`.
> - Keep commit messages descriptive. Netlify auto-deploys `main`, so every push is a release.

---

## 1. Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 5, TypeScript, Tailwind CSS (purple/indigo design system, Plus Jakarta Sans + Inter) |
| Routing | react-router-dom |
| Charts / PDF | Recharts 2.12.7 (pay trend), jsPDF 2.5.2 (payslip PDFs) |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions on Deno, pg_cron, pg_net) — London region |
| Email | Resend (server-side key only) |
| Hosting | Netlify (auto-deploy on push to `main`) |
| Source control | GitHub: `DavidAnalytics/dl-compliance` |

Supabase project ref: `usedlwwfursasuybzhvz` · API URL: `https://usedlwwfursasuybzhvz.supabase.co` · App URL: `app.dlbusinesssystems.com`.

---

## 2. Repository layout

```
src/
  App.tsx                 Route table + shells (StaffShell, EmpShell, RootRoute)
  main.tsx, index.css     Entry + global styles (incl. .policy-prose)
  config/nav.ts           Sidebar nav per workspace (hrNav, complianceNav, workerNav) + APP_META
  contexts/               AuthContext (session, profile, role)
  lib/                    supabase client, compliance helpers, me.ts, payslipPdf.ts, dlLogo.ts, etc.
  components/             Shared UI (ui.tsx primitives, PolicyReader.tsx, PayslipsPanel.tsx, ...)
  pages/                  Top-level + staff pages (Login, Policies, Reports, ...)
    me/                   Employee self-service (MyPay, MyPolicies, MyLeave, ...)
    hr/                   DL People staff pages (HrDashboard, Enquiries, HrSettings, ...)
    compliance/           DL Compliance staff pages (dashboard, right-to-work, reporting, ...)
  pages/Landing.tsx       Public marketing landing page (rendered at "/")
  pages/landing.css       Landing styles, scoped under #dl-landing
  assets/                 landing-hero.jpg, dl-logo.png
supabase/
  functions/              Edge function source (freeagent-sync, freeagent-oauth, enquiry-notify, nightly-backup, alerts-digest)
  migrations/             Numbered SQL migrations (0001 … 0031)
DOCUMENTATION.md          Business-level system overview
DEVELOPER.md              This file
SETUP.md, README.md, PHASE1-UPDATE.md
```

---

## 3. Build & deploy

- `npm install`, `npm run dev` (local), `npm run build` (type-check + production build).
- Push to `main` → Netlify builds and deploys automatically. There is no separate release step.
- Database migrations are applied to the Supabase project directly (Supabase MCP / CLI). Edge functions are deployed to Supabase; their source is mirrored in `supabase/functions/` for the record.
- Netlify serves the SPA with a catch-all rewrite to `index.html` so client-side routes resolve.

---

## 4. Environment & secrets

Supabase Edge Function secrets (set in the Supabase dashboard, never in the repo):

| Secret | Used by |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | all edge functions |
| `RESEND_API_KEY` | `nightly-backup`, `alerts-digest`, `enquiry-notify` |
| `FREEAGENT_CLIENT_SECRET` | `freeagent-oauth`, `freeagent-sync` |

Frontend uses the Supabase URL + publishable (anon) key via `src/lib/supabase.ts` (Vite env). The anon key is public by design; all protection is via RLS.

Resend sends from `alerts@dlbusinesssystems.com` (verified domain). Recipients are configured in the `settings` table (`backup_emails`, `alert_emails`, `enquiry_emails`), not hardcoded.

---

## 5. Routing map (`src/App.tsx`)

- **Public:** `/` (Landing — signed-out visitors; signed-in users are redirected to their dashboard via `RootRoute`), `/login`, `/reset-password`.
- **Employee** (`EmpShell`, worker role): `/me`, `/me/details`, `/me/leave`, `/me/pay`, `/me/documents`, `/me/policies`.
- **DL People / HR** (`StaffShell app="hr"`): `/hr`, `/hr/employees` (+ `/new`, `/:id`, `/:id/edit`), `/hr/leave`, `/hr/absence`, `/hr/recruitment`, `/hr/onboarding`, `/hr/documents`, `/hr/policies`, `/hr/news`, `/hr/enquiries`, `/hr/settings`.
- **DL Compliance** (`StaffShell app="compliance"`): `/compliance`, `/compliance/workers` (+ `/new`, `/:id`, `/:id/edit`), `/right-to-work`, `/employment`, `/absence`, `/documents`, `/reporting`, `/audit`, `/reports`, `/compliance/settings`.

`StaffShell` and `EmpShell` enforce that staff stay out of the employee portal and employees stay out of staff areas; the database enforces the same via RLS.

---

## 6. Auth, roles & RLS

- Auth is Supabase Auth (email/password, self-service reset). `AuthContext` exposes `session` and `profile` (with `role`).
- Roles are the `app_role` enum. Staff roles seen in policies: `admin`, `authorising_officer`, `hr`; the employee role is `worker`. (Key-personnel designations such as Level 1 User / Key Contact are held in `key_personnel`, separate from login roles.)
- RLS is on for every table. Reusable SQL helpers:
  - `current_user_has_role(app_role[])` — true if the caller holds any of the listed roles.
  - `is_active_user()` — caller is an active, non-left user.
  - `owns_worker(uuid)` — caller is the worker that row belongs to (drives employee self-service access).
- Typical pattern: staff policies use `current_user_has_role(ARRAY['admin','authorising_officer','hr']::app_role[])`; employee read policies use `owns_worker(worker_id)`.

---

## 7. Data model (key tables)

Core (from the original build): `organisation`, `settings`, `departments`, `workers`, `app_users`, `key_personnel`, `soc_going_rates`, `leave_types`, `leave_entitlements`, `leave_requests`, `absences`, `bank_holidays`, `right_to_work_checks`, `dbs_checks`, `documents`, `required_documents`, `reportable_events`, `role_eligibility_reviews`, `policies`, `acknowledgements`, `announcements`, `alerts`, `crs_snapshots`, `audit_log`.

Added in the Dec 2026 payroll + landing + enquiries work:

- **`freeagent_tokens`** — single-row (`id = 1`) OAuth token store for FreeAgent (access/refresh/expiry/raw). RLS on, no policies = service-role only.
- **`payslips`** — one row per worker per pay period. Columns: `worker_id`, `freeagent_user_url`, `period_year`, `period`, `dated_on`, `frequency`, `gross_pay`, `net_pay`, `income_tax`, `employee_ni`, `pension`, `ytd_gross`, `ytd_tax`, `ytd_ni`, `raw` (jsonb full FreeAgent payslip), `updated_at`. Unique `(worker_id, period_year, period)`. RLS: worker reads own via `owns_worker()`, staff (admin/AO/HR) read/write all.
- **`workers`** new columns: `freeagent_user_url` (maps a worker to a FreeAgent user), `national_insurance`, `payroll_name` (full name as held in FreeAgent).
- **`organisation.paye_reference`** — e.g. `120/KF16380`, shown on payslips, editable in Compliance settings.
- **`enquiries`** — website contact-form leads: `name`, `email`, `phone`, `company`, `sponsored_workers`, `message`, `source`, `handled`, `created_at`. RLS: `anon`+`authenticated` may INSERT (with table grants); only staff may SELECT/UPDATE. AFTER INSERT trigger `enquiry_notify_trg` → `notify_enquiry()` → calls the `enquiry-notify` edge function via `pg_net`.
- **`settings.enquiry_emails`** (text[]) — recipients for enquiry notifications (default `info@dlbusinesssystems.com`).

SQL helper `freeagent_status()` (SECURITY DEFINER, granted to authenticated) returns `{connected, token_updated_at, payslip_count, latest_payslip}` for the HR Settings FreeAgent card.

---

## 8. Storage

- Single private bucket: **`documents`**. Holds HR/worker documents and policy PDFs (policy files under a `policies/` path). Served via short-lived signed URLs. Uploads happen client-side from staff screens.

---

## 9. Edge functions (`supabase/functions/`)

| Function | verify_jwt | Purpose |
|---|---|---|
| `freeagent-oauth` | false | FreeAgent OAuth 2.0 — starts the authorise redirect and handles the callback, storing tokens in `freeagent_tokens`. |
| `freeagent-sync` | true | Refreshes the token and pulls payroll for the current and previous tax years; derives gross/net and computes true YTD; maps strictly by FreeAgent user → worker; upserts `payslips` and enriches the worker (NI number, address, payroll name). Run nightly and on demand. |
| `enquiry-notify` | false | Sends an email (via Resend) to `settings.enquiry_emails` when a new enquiry is inserted; reply-to set to the enquirer. Invoked by the DB trigger. |
| `nightly-backup` | true | Exports all listed tables to a dated JSON and emails it to `settings.backup_emails`, with a scheduled-job health check. Table list includes `payslips`, `enquiries`, `acknowledgements`. |
| `alerts-digest` | true | Emails the day's open alerts to `settings.alert_emails`. |
| `freeagent-probe` | true | **Decommissioned** diagnostic (returns HTTP 410). Safe to delete. |

Cron→function calls use `pg_net` with the project's anon JWT (see the cron jobs / trigger).

---

## 10. Scheduled jobs (pg_cron, UTC)

| Job | Schedule | Does |
|---|---|---|
| `nightly-backup` | `30 2 * * *` (02:30) | Full DB export + systems check email |
| `freeagent-sync` | `0 3 * * *` (03:00) | Pull payslips from FreeAgent |
| `compute-crs` | `45 5 * * *` (05:45) | Recompute the readiness score, save a snapshot |
| `generate-alerts` | `0 6 * * *` (06:00) | Build alerts from upcoming/overdue dates |
| `alerts-digest-email` | `15 6 * * *` (06:15) | Email open alerts to HR |

---

## 11. Feature modules

### Public landing page (`src/pages/Landing.tsx`, `landing.css`)
- Rendered at `/` for signed-out visitors (`RootRoute` redirects signed-in users to their dashboard).
- The page markup is authored HTML (to preserve inline SVGs) rendered via `dangerouslySetInnerHTML`; **all CSS is scoped under `#dl-landing`** so it never affects the app shell. Locked to light mode.
- Sections: hero (with readiness badge), trust strip, risk-metrics band (Home Office enforcement figures), two-apps, capabilities (includes the payroll integration), audit-pack feature, cost, pricing (3 tiers), closing CTA, footer.
- Nav: Platform / Compliance / Pricing anchors, Get in touch, Login. Mobile-first: a hamburger button opens a dropdown menu.
- **Get in touch** opens a React modal (`ContactModal`) that inserts into `enquiries`. Spam guard: a hidden honeypot field + a 1.5s time check silently drop bots. Login links go to `/login`; pricing CTAs and Get in touch open the enquiry modal.
- Fonts: Plus Jakarta Sans + Inter (added to `index.html`).

### My Pay / payroll (`src/pages/me/MyPay.tsx`, `src/lib/payslipPdf.ts`, `dlLogo.ts`)
- Employee self-service pay portal at `/me/pay`, three tabs:
  - **Pay Overview** — latest gross/net cards with % change, interactive Recharts trend (6M/12M, gross/net toggles), data-derived pay notes.
  - **Get Payslip** — tax-year + pay-period selectors; nothing shows until both are chosen; renders the payslip in-app with a download icon; updates live.
  - **Pay History** — table with tax-year filter, sort, Paid/Scheduled status, per-row PDF.
- `payslipPdf.ts` builds an official payslip PDF (jsPDF) matching the FreeAgent layout: PRIVATE AND CONFIDENTIAL header, DL logo (top and footer), employer block with PAYE reference, employee NI/payroll number/tax code, Payments / Deductions / Year to Date columns, totals boxes, employer-pension placeholder line, and a footer crediting Dolan Accountancy Limited.
- Staff see payslips on the worker profile via `components/PayslipsPanel.tsx`.

### FreeAgent integration
- OAuth app CLIENT_ID `Qv4sK9-j5bAuFUzmBg3PAw`; redirect URI `https://usedlwwfursasuybzhvz.supabase.co/functions/v1/freeagent-oauth`; secret in `FREEAGENT_CLIENT_SECRET`.
- FreeAgent payslips are **component-based** (no gross/net totals in the API). `freeagent-sync` derives `gross = sum(pay components)`, `net = gross − sum(deductions)` (a negative `tax_deducted` is a refund, so net can exceed gross).
- **YTD** is `total_pay/tax_in_previous_employment` (from the payroll profile) **plus** the cumulative periods in the tax year; this reproduces FreeAgent's own YTD figures exactly.
- **Mapping is strict**: a payslip is stored only for the worker whose `freeagent_user_url` matches; FreeAgent users with no worker record (e.g. the director) are skipped, so one person's pay never lands on another's record.
- Connect / "Sync now" live on the HR Settings FreeAgent card.

### Policies (`src/pages/Policies.tsx`, `src/pages/me/MyPolicies.tsx`, `src/components/PolicyReader.tsx`)
- `policies` rows carry a `body` (authored HTML) and/or a `file_path` (PDF in the `documents` bucket), plus `version`, `effective_date`, `review_date`, `is_published`.
- `PolicyReader` renders the body in-app (styled by `.policy-prose` in `index.css`) with a Download/print-to-PDF option; employees read then **Acknowledge** (tracked per version in `acknowledgements`). Staff can also upload a PDF, which bumps the version.
- The library is seeded with **22 standard policies tailored to DL Business Systems Ltd** (v1.0, effective 2027-01-01, annual review), covering conduct, fairness, leave & absence, health & safety, information & IT, immigration & sponsor-licence compliance, and governance. This content was loaded as data (in the DB and the nightly backup), not as a schema migration.

### Enquiries (`src/pages/hr/Enquiries.tsx`)
- HR sidebar page listing website leads with contact links, open count, and a "handled" toggle (staff-only via RLS). Backed by the `enquiries` table, the notify trigger, and `enquiry-notify`.

### Existing modules (unchanged, see `DOCUMENTATION.md`)
HR (employees, leave, absence, recruitment, onboarding, documents, news), Compliance (engaged workers, right-to-work wizard, employment & CoS, absence monitoring, change-reporting wizard, audit trail, audit-pack reports), the six-domain readiness score, the alerts engine, and search.

---

## 12. Migrations

Numbered SQL under `supabase/migrations/`. Recent additions:

- `0023_freeagent_payroll` — `freeagent_tokens`, `payslips`, `workers.freeagent_user_url`.
- `0024_freeagent_status` — `freeagent_status()` RPC.
- `0025_paye_reference` — `organisation.paye_reference`.
- `0026_worker_national_insurance` — `workers.national_insurance`.
- `0027_payslip_ytd_and_payroll_name` — `payslips.ytd_*`, `workers.payroll_name`.
- `0028_enquiries` — `enquiries` table + RLS.
- `0029_enquiries_grants` — table grants for anon/authenticated.
- `0031_enquiry_notify_trigger` — `settings.enquiry_emails`, `notify_enquiry()` + AFTER INSERT trigger.

Note: the 22-policy content is seeded data (loaded via SQL updates/inserts), held in the database and the nightly backup rather than a migration file. See `supabase/migrations/MIGRATIONS-NOTES.md` for the running notes.

---

## 13. Change log — December 2026

1. **FreeAgent payroll integration** — OAuth connect, nightly + on-demand sync, payslips with derived gross/net and accurate YTD, PAYE reference, NI number and payroll name pulled from FreeAgent. Strict worker mapping fixed a bug where the director's payslip overwrote the sponsored worker's.
2. **My Pay employee portal** — rebuilt pay experience (overview with trend chart, get-payslip, history) and an official downloadable payslip PDF with the DL logo and Dolan Accountancy footer.
3. **Public landing page** at `/` — marketing front page with risk metrics, pricing, mobile menu, and a Get in touch enquiry form; signed-in users still go straight to their dashboard.
4. **Enquiries capture** — `enquiries` table, email notification to `info@dlbusinesssystems.com`, HR Enquiries page, honeypot spam guard, and inclusion in the nightly backup.
5. **Policy library populated** — 22 standard policies tailored to the company, with an in-app reader and print-to-PDF.
6. Fixes: employee record linking on first sign-in; landing badge focus-outline removed.
