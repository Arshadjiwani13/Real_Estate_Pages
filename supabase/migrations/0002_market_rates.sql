-- Locality price ticker: Government Ready Reckoner (Annual Statement of Rates) figures,
-- entered by the admin from the official IGR Maharashtra site.
-- Run once in Supabase Dashboard → SQL Editor.

create table market_rates (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  locality text not null,
  flat_rate_sqft numeric check (flat_rate_sqft is null or flat_rate_sqft >= 0),
  land_rate_sqft numeric check (land_rate_sqft is null or land_rate_sqft >= 0),
  rate_year text not null,            -- e.g. '2026-27'
  zone_ref text,                      -- official zone / sub-zone number, for your reference
  is_visible boolean not null default true,
  display_order int not null default 0,
  updated_at timestamptz not null default now(),
  check (flat_rate_sqft is not null or land_rate_sqft is not null)
);

alter table market_rates enable row level security;

create policy "public read visible rates" on market_rates
  for select using (is_visible or is_admin());
create policy "admin write rates" on market_rates
  for all using (is_admin()) with check (is_admin());
