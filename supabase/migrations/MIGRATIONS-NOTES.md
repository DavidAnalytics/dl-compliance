# Migration notes — manual and out-of-band steps

The numbered `.sql` files are the schema history. A few operational steps were
applied directly to the live project and are recorded here so the setup is
fully reproducible from the repository.

## 1. Enum value (before 0017)

`ALTER TYPE ... ADD VALUE` cannot run in the same transaction that uses the new
value, so it is applied on its own, before migration 0017:

```sql
alter type alert_type add value if not exists 'leave_request';
```

## 2. Scheduled jobs (pg_cron)

Four nightly jobs run in the project. The two that call compute-only SQL are
created inside their migrations; the two that send email call an edge function
over HTTP with the project's **anon** key (publishable, not secret).

| Job                 | Schedule (UTC) | Action                                   |
|---------------------|----------------|------------------------------------------|
| nightly-backup      | `30 2 * * *`   | invoke `nightly-backup` edge function    |
| compute-crs         | `45 5 * * *`   | `select compute_crs();`                  |
| generate-alerts     | `0 6 * * *`    | `select generate_alerts();`              |
| alerts-digest-email | `15 6 * * *`   | invoke `alerts-digest` edge function     |
| freeagent-sync      | `0 3 * * *`    | invoke `freeagent-sync` edge function    |

Edge-function jobs are scheduled like this (replace `<ANON_KEY>` with the
project anon key, and the slug/url with the target function):

```sql
select cron.schedule('nightly-backup', '30 2 * * *', $$
  select net.http_post(
    url := 'https://<project-ref>.supabase.co/functions/v1/nightly-backup',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer <ANON_KEY>'
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
$$);
```

## 3. Edge functions

Deployed to the Supabase project (sources under `supabase/functions/`):

- **alerts-digest** — nightly email of open alerts to the HR recipients in
  `settings.alert_emails`.
- **nightly-backup** — full table export emailed to `settings.backup_emails`,
  with a scheduled-job health summary from `job_health()`.

Both require the `RESEND_API_KEY` edge-function secret and send from
`settings.alert_from` (a Resend-verified sender on the company domain).

### FreeAgent payroll (migrations 0023, 0024)

- **freeagent-oauth** — deployed with `verify_jwt = false`. Starts the FreeAgent
  consent flow and receives the callback, storing tokens in `freeagent_tokens`.
  The app's registered redirect URI is this function's URL.
- **freeagent-sync** — refreshes the token and pulls payroll periods and payslips
  into `payslips`, mapped to workers. Runs nightly and on the Settings "Sync now".

Requires the `FREEAGENT_CLIENT_SECRET` edge-function secret (the FreeAgent app's
OAuth Secret). The OAuth Identifier is a constant in both functions. The
developer app is registered at dev.freeagent.com for the company's own data
(standard company API, not the Accountancy Practice API). Connect once by
visiting the freeagent-oauth URL while signed into FreeAgent.

`freeagent-sync` (v4) maps payslips strictly by FreeAgent user → worker
(`workers.freeagent_user_url`), skips users with no worker record, derives
gross/net from pay components, and computes YTD as previous-employment opening
balances plus cumulative periods. A one-off diagnostic function
`freeagent-probe` was used during development and is now decommissioned
(returns HTTP 410); it can be deleted.

### Enquiries (migrations 0028, 0029, 0031)

- **enquiry-notify** — deployed with `verify_jwt = false`. On a new row in
  `enquiries`, emails the recipients in `settings.enquiry_emails` (default
  `info@dlbusinesssystems.com`) via Resend, with reply-to set to the enquirer.
- The `enquiries` table allows anon INSERT (with table grants in 0029) and
  staff-only SELECT/UPDATE. Migration 0031 adds `settings.enquiry_emails`, the
  `notify_enquiry()` trigger function, and the AFTER INSERT trigger that calls
  `enquiry-notify` over `pg_net`.

## 4. Policy library content (data seed)

The 22 standard policies tailored to DL Business Systems Ltd were loaded as
**data** (SQL updates/inserts into `policies`, setting `body`, `version` 1.0,
`effective_date` 2027-01-01 and `review_date` 2028-01-01), not as a schema
migration. The content lives in the database and is included in the nightly
backup export. Re-seeding, if ever needed, means re-running those inserts
against `policies` for organisation `00000000-0000-0000-0000-0000000000d1`.

## 5. Supabase auth configuration (dashboard)

Password reset relies on Authentication → URL Configuration:

- Site URL: `https://app.dlbusinesssystems.com`
- Redirect URLs: `https://app.dlbusinesssystems.com/**`
