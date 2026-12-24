-- Migration 0023: FreeAgent payroll integration.
-- A token store that only the service role can read, plus a payslips table.

create table if not exists freeagent_tokens (
  id int primary key default 1,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  scope text,
  company_url text,
  raw jsonb,
  updated_at timestamptz not null default now(),
  constraint freeagent_tokens_single_row check (id = 1)
);
-- RLS on, no policies: only the service role (which bypasses RLS) can touch tokens.
alter table freeagent_tokens enable row level security;
revoke all on freeagent_tokens from anon, authenticated;

-- Link a worker to their FreeAgent user.
alter table workers add column if not exists freeagent_user_url text;

create table if not exists payslips (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid references workers(id) on delete set null,
  freeagent_user_url text,
  period_year int not null,
  period int not null,
  dated_on date,
  frequency text,
  gross_pay numeric,
  net_pay numeric,
  income_tax numeric,
  employee_ni numeric,
  pension numeric,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (worker_id, period_year, period)
);

alter table payslips enable row level security;

create policy payslips_select on payslips for select
  using (is_active_user() and (owns_worker(worker_id)
         or current_user_has_role(array['admin','authorising_officer','hr']::app_role[])));

create policy payslips_write on payslips for all
  using (current_user_has_role(array['admin','authorising_officer','hr']::app_role[]))
  with check (current_user_has_role(array['admin','authorising_officer','hr']::app_role[]));

grant select, insert, update, delete on payslips to authenticated;
grant select, insert, update, delete on payslips to service_role;

create index if not exists payslips_worker_idx on payslips (worker_id, period_year desc, period desc);
