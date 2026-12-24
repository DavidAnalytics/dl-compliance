-- Public enquiry capture from the landing page.
create table if not exists enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  company text,
  sponsored_workers text,
  message text,
  source text default 'landing',
  handled boolean default false,
  created_at timestamptz default now()
);
alter table enquiries enable row level security;

-- Public visitors may submit an enquiry; no anonymous reads.
drop policy if exists "enquiries_public_insert" on enquiries;
create policy "enquiries_public_insert" on enquiries
  for insert to anon, authenticated with check (true);

-- Staff (admin / AO / HR) can read and manage enquiries.
drop policy if exists "enquiries_staff_select" on enquiries;
create policy "enquiries_staff_select" on enquiries
  for select to authenticated
  using (current_user_has_role(ARRAY['admin','authorising_officer','hr']::app_role[]));

drop policy if exists "enquiries_staff_update" on enquiries;
create policy "enquiries_staff_update" on enquiries
  for update to authenticated
  using (current_user_has_role(ARRAY['admin','authorising_officer','hr']::app_role[]));
