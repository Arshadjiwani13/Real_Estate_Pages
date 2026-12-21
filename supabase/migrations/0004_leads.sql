-- 0004: channel tracking on enquiries, and the lead monitor.
-- Safe to run more than once.

-- Which channel an enquiry came from (the ?src= tag on the shared link, or the referring site).
alter table enquiries add column if not exists source text;
do $$ begin
  alter table enquiries add constraint enquiries_source_len check (source is null or char_length(source) <= 60);
exception when duplicate_object then null; end $$;

-- Search terms for the lead monitor (one per line in Admin → Leads). Empty = built from the listings.
alter table site_settings add column if not exists lead_queries text[];

-- Public web posts found by the lead monitor. Only the link, title and snippet are kept:
-- no names or phone numbers are collected, and nothing is posted anywhere.
create table if not exists lead_finds (
  id uuid primary key default gen_random_uuid(),
  url text not null unique check (char_length(url) <= 2000),
  title text,
  snippet text,
  host text,
  query text,
  age text,
  status text not null default 'new' check (status in ('new', 'reviewed', 'replied', 'ignored')),
  found_at timestamptz not null default now()
);
create index if not exists lead_finds_found_at on lead_finds (found_at desc);

alter table lead_finds enable row level security;
drop policy if exists "admin manage lead finds" on lead_finds;
create policy "admin manage lead finds" on lead_finds
  for all using (is_admin()) with check (is_admin());
