-- Migration 0024: connection status for the UI, exposing no token.
create or replace function freeagent_status()
returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'connected', exists (select 1 from freeagent_tokens where id = 1 and refresh_token is not null),
    'token_updated_at', (select updated_at from freeagent_tokens where id = 1),
    'payslip_count', (select count(*) from payslips),
    'latest_payslip', (select max(dated_on) from payslips)
  );
$$;
revoke execute on function freeagent_status() from public, anon;
grant execute on function freeagent_status() to authenticated;
