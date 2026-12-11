-- One file for everything added after the first setup. Safe to run more than once.
-- Supabase Dashboard → SQL Editor → paste → Run.
--
--  1. Market rates table for the price ticker (same as 0002; skipped if it already exists)
--  2. Link-only listings: reachable by their link, never shown in lists, sitemap or the public API
--  3. Sold / rented listings disappear from the site after a set number of days
--  4. "I am a broker / agent" flag on enquiries

-- 1. Market rates ------------------------------------------------------------
create table if not exists market_rates (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  locality text not null,
  flat_rate_sqft numeric check (flat_rate_sqft is null or flat_rate_sqft >= 0),
  land_rate_sqft numeric check (land_rate_sqft is null or land_rate_sqft >= 0),
  rate_year text not null,
  zone_ref text,
  is_visible boolean not null default true,
  display_order int not null default 0,
  updated_at timestamptz not null default now(),
  check (flat_rate_sqft is not null or land_rate_sqft is not null)
);
alter table market_rates enable row level security;
drop policy if exists "public read visible rates" on market_rates;
create policy "public read visible rates" on market_rates
  for select using (is_visible or is_admin());
drop policy if exists "admin write rates" on market_rates;
create policy "admin write rates" on market_rates
  for all using (is_admin()) with check (is_admin());

-- 2–4. New columns -----------------------------------------------------------
alter table properties add column if not exists is_unlisted boolean not null default false;
alter table properties add column if not exists status_changed_at timestamptz not null default now();
alter table enquiries add column if not exists is_broker boolean not null default false;
alter table site_settings add column if not exists hide_closed_after_days int not null default 30;

create or replace function touch_status_changed()
returns trigger language plpgsql as $$
begin
  if new.status is distinct from old.status then
    new.status_changed_at = now();
  end if;
  return new;
end $$;
drop trigger if exists properties_status_changed on properties;
create trigger properties_status_changed before update on properties
  for each row execute function touch_status_changed();

-- Link-only listings are invisible to the public API; only the function below returns them.
drop policy if exists "public read published" on properties;
create policy "public read published" on properties
  for select using ((is_published and not is_unlisted) or is_admin());

drop policy if exists "public read images of published" on property_images;
create policy "public read images of published" on property_images
  for select using (
    is_admin() or exists (
      select 1 from properties p where p.id = property_id and p.is_published and not p.is_unlisted
    )
  );

-- Fetch one published listing (listed or link-only) by its exact link name.
create or replace function get_listing_by_slug(p_slug text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select to_jsonb(p) || jsonb_build_object(
    'property_images',
    coalesce((select jsonb_agg(to_jsonb(i) order by i.sort_order) from property_images i where i.property_id = p.id), '[]'::jsonb)
  )
  from properties p
  where p.slug = p_slug and p.is_published
  limit 1;
$$;
revoke all on function get_listing_by_slug(text) from public;
grant execute on function get_listing_by_slug(text) to anon, authenticated;

-- 5. Neutral tagline: replaces only the original default text, never one you wrote yourself.
update site_settings
set tagline = 'Selected homes, land and commercial spaces in Pune and Yavatmal.',
    tagline_hi = 'पुणे और यवतमाल में चुनिंदा घर, ज़मीन और व्यावसायिक स्थान।'
where id = 1 and (tagline ilike '%directly by the owners%' or tagline ilike '%one family portfolio%');
