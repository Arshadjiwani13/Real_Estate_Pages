-- 0006: Ready Reckoner office / shop rates, and listings the admin adds by hand for the commercial analysis.
-- Safe to run more than once.

alter table market_rates add column if not exists office_rate_sqft numeric;
alter table market_rates add column if not exists shop_rate_sqft numeric;

create table if not exists commercial_listings (
  id uuid primary key default gen_random_uuid(),
  locality text not null check (char_length(locality) <= 80),
  kind text not null check (kind in ('office', 'shop')),
  deal text not null check (deal in ('sale', 'rent')),
  price numeric not null check (price > 0),
  area_sqft numeric not null check (area_sqft > 0),
  area_basis text check (area_basis in ('carpet', 'built-up', 'super built-up')),
  url text check (char_length(url) <= 2000),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists commercial_listings_locality on commercial_listings (locality, kind, deal);

alter table commercial_listings enable row level security;
drop policy if exists "admin manage commercial listings" on commercial_listings;
create policy "admin manage commercial listings" on commercial_listings
  for all using (is_admin()) with check (is_admin());
