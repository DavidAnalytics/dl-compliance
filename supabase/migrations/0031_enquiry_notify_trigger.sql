-- Email notification to info@ when a website enquiry is submitted.
alter table settings add column if not exists enquiry_emails text[] default array['info@dlbusinesssystems.com']::text[];
update settings set enquiry_emails = array['info@dlbusinesssystems.com']::text[]
  where enquiry_emails is null or array_length(enquiry_emails,1) is null;

create or replace function notify_enquiry() returns trigger
language plpgsql security definer set search_path = public, net as $$
begin
  perform net.http_post(
    url := 'https://usedlwwfursasuybzhvz.supabase.co/functions/v1/enquiry-notify',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := jsonb_build_object('id', NEW.id)
  );
  return NEW;
end; $$;

drop trigger if exists enquiry_notify_trg on enquiries;
create trigger enquiry_notify_trg after insert on enquiries
for each row execute function notify_enquiry();
