-- Table grants (RLS still gates row access).
grant insert on public.enquiries to anon, authenticated;
grant select, update on public.enquiries to authenticated;
