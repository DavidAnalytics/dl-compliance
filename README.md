# DL Compliance

People and sponsor compliance platform for **DL Business Systems Ltd** (company number 17211065).

A single system of record that holds HR data and layers the UKVI sponsor duties engine on top: the Engaged Workers Register, Right to Work and eVisa checks, absence monitoring, document management, the policy library, an append-only audit trail, and the **DL Compliance Readiness Score (DL-CRS)** across six domains.

The platform is live at **app.dlbusinesssystems.com**, running both workspaces (DL People for HR and DL Compliance for sponsor duties), the employee self-service portal, the readiness score and nightly automation, a FreeAgent payroll integration, a public landing page with enquiry capture, and a populated policy library.

**Documentation:**
- `DEVELOPER.md` — engineering reference (architecture, data model, routes, edge functions, scheduled jobs, environment). Start here if you are picking up the code.
- `DOCUMENTATION.md` — business-level overview of what each feature does.
- `supabase/migrations/MIGRATIONS-NOTES.md` — manual/out-of-band setup steps.
- `SETUP.md` — first-time environment setup.

## Stack

- **Front end:** React 18, Vite, TypeScript, Tailwind; Recharts (charts) and jsPDF (payslip PDFs)
- **Data and auth:** Supabase (Postgres, Auth, Storage, Row Level Security, Edge Functions, pg_cron, pg_net), London region
- **Hosting:** Netlify (auto-deploy on push to `main`)
- **Email:** Resend (server-side key only)
- **Integrations:** FreeAgent (payroll, OAuth)

## Project layout

```
dl-compliance/
  src/
    components/     Shared UI, PolicyReader, PayslipsPanel, ProtectedRoute
    contexts/       AuthContext
    config/         nav.ts (sidebars per workspace)
    lib/            supabase client, CRS model, payslipPdf, helpers
    pages/          Login, Landing, Policies, Reports, ...
      me/           Employee self-service (MyPay, MyPolicies, ...)
      hr/           DL People staff pages (incl. Enquiries, Settings)
      compliance/   DL Compliance staff pages
    types/          database types
  supabase/
    functions/      Edge functions (freeagent-sync, enquiry-notify, nightly-backup, ...)
    migrations/     Numbered SQL (0001 … 0031) + MIGRATIONS-NOTES.md
  netlify.toml      build + SPA rewrite + security headers
```

See `DEVELOPER.md` for the full map.

## Setup

See **SETUP.md** for the full step-by-step. In short:

1. Create a Supabase project in the **London (London, eu-west-2)** region.
2. Run the numbered migration files in `supabase/migrations/` in order, and deploy the edge functions in `supabase/functions/` (see MIGRATIONS-NOTES.md for secrets, cron jobs and out-of-band steps).
3. Create a private Storage bucket named `documents`.
4. Create your first admin user and link it in `app_users`.
5. Deploy this repo to Netlify and set the two `VITE_` environment variables.

## Local development

```bash
cp .env.example .env.local      # fill in your Supabase URL and anon key
npm install
npm run dev                     # http://localhost:5173
```

## Notes

Internal record-keeping system. Not a substitute for legal advice. UKVI reporting
thresholds and reportable events are designed to be editable in settings as the
rules change.
