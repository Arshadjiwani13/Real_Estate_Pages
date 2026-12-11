-- Jiwani Properties: schema, security (RLS) and storage
-- Run once in Supabase Dashboard → SQL Editor (or `supabase db push`).

-- ───────────── Enums ─────────────
create type property_category as enum ('residential', 'commercial', 'plot', 'agricultural');
create type deal_type as enum ('sale', 'rent');
create type listing_status as enum ('available', 'under_negotiation', 'sold', 'rented');
create type enquiry_status as enum ('new', 'contacted', 'closed');

-- ───────────── Admin allow-list ─────────────
-- Only emails in this table can manage data. Add yours after creating the user:
--   insert into admin_users (email) values ('you@example.com');
create table admin_users (
  email text primary key
);
alter table admin_users enable row level security;
-- No policies: nobody can read/write it through the API.

create or replace function is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ───────────── Properties ─────────────
create table properties (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,

  -- Mandatory (draft)
  title text not null,
  category property_category not null,
  deal_type deal_type not null,

  -- Visibility
  is_published boolean not null default false,
  is_featured boolean not null default false,
  status listing_status not null default 'available',
  display_order int not null default 0,

  -- Everything below is optional
  title_hi text,
  description text,
  description_hi text,
  sub_type text,

  price numeric,              -- sale price (₹)
  monthly_rent numeric,       -- rent (₹ / month)
  security_deposit numeric,
  maintenance numeric,        -- ₹ / month
  price_negotiable boolean not null default false,
  price_on_request boolean not null default false,

  carpet_area numeric,
  built_up_area numeric,
  super_built_up_area numeric,
  plot_area numeric,
  area_unit text not null default 'sqft',   -- sqft | sqm | acre | guntha | hectare

  bhk int,
  bathrooms int,
  balconies int,
  floor_no int,
  total_floors int,
  facing text,
  furnishing text,            -- unfurnished | semi | fully
  covered_parking int,
  open_parking int,
  property_age text,
  possession text,            -- ready | under_construction
  available_from date,
  amenities text[] not null default '{}',
  washrooms int,
  frontage_ft numeric,

  zoning text,
  road_width_ft numeric,
  boundary_wall boolean,
  corner_plot boolean,
  water_source text,
  electricity boolean,
  soil_notes text,

  ownership text,             -- freehold | leasehold | power_of_attorney
  rera_no text,
  oc_cc_status text,
  clear_title boolean,

  city text,
  locality text,
  address text,
  pincode text,
  latitude double precision,
  longitude double precision,
  show_exact_location boolean not null default false,
  landmarks jsonb not null default '[]',    -- [{ "name": "Phoenix Mall", "distance": "1.2 km" }]

  video_url text,
  floor_plan_url text,
  brochure_url text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index properties_public_idx on properties (is_published, is_featured, display_order);

create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger properties_touch before update on properties
for each row execute function touch_updated_at();

-- Publishing guard: minimum details needed before a listing can go live.
create or replace function check_publish_minimums()
returns trigger language plpgsql as $$
begin
  if new.is_published then
    if coalesce(trim(new.city), '') = '' or coalesce(trim(new.locality), '') = '' then
      raise exception 'City and locality are required to publish';
    end if;
    if coalesce(new.carpet_area, new.built_up_area, new.super_built_up_area, new.plot_area) is null then
      raise exception 'An area value is required to publish';
    end if;
    if not new.price_on_request and coalesce(new.price, new.monthly_rent) is null then
      raise exception 'Price/rent (or "Price on request") is required to publish';
    end if;
    if tg_op = 'UPDATE' and not exists (select 1 from property_images where property_id = new.id) then
      raise exception 'At least one photo is required to publish';
    end if;
    if tg_op = 'INSERT' then
      raise exception 'Save the listing and add a photo before publishing';
    end if;
  end if;
  return new;
end;
$$;

-- ───────────── Images ─────────────
create table property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  url text not null,
  storage_path text,
  alt text,
  sort_order int not null default 0,
  is_cover boolean not null default false,
  created_at timestamptz not null default now()
);
create index property_images_property_idx on property_images (property_id, sort_order);

create trigger properties_publish_guard before insert or update on properties
for each row execute function check_publish_minimums();

-- ───────────── Enquiries ─────────────
create table enquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references properties (id) on delete set null,
  property_title text,
  name text not null check (char_length(name) between 2 and 100),
  phone text not null check (char_length(phone) between 7 and 20),
  email text check (email is null or char_length(email) <= 200),
  message text check (message is null or char_length(message) <= 2000),
  status enquiry_status not null default 'new',
  created_at timestamptz not null default now()
);
create index enquiries_created_idx on enquiries (created_at desc);

-- Basic abuse protection: max 5 enquiries per phone number per hour.
create or replace function enquiry_rate_limit()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from enquiries
      where phone = new.phone and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many enquiries, please try again later';
  end if;
  new.status := 'new';
  return new;
end;
$$;
create trigger enquiries_rate_limit before insert on enquiries
for each row execute function enquiry_rate_limit();

-- ───────────── Site settings (single row) ─────────────
create table site_settings (
  id int primary key default 1 check (id = 1),
  brand_name text not null default 'Jiwani Properties',
  tagline text,
  tagline_hi text,
  phone text,
  whatsapp text,
  email text,
  office_address text,
  about text,
  about_hi text,
  updated_at timestamptz not null default now()
);
insert into site_settings (id, tagline, tagline_hi)
values (1, 'Homes, commercial spaces, plots and farm land from one family portfolio.',
           'एक परिवार के पोर्टफोलियो से घर, व्यावसायिक स्थान, प्लॉट और खेती की ज़मीन।');

-- ───────────── Row Level Security ─────────────
alter table properties enable row level security;
alter table property_images enable row level security;
alter table enquiries enable row level security;
alter table site_settings enable row level security;

-- Public: read only published listings
create policy "public read published" on properties
  for select using (is_published or is_admin());
create policy "admin write properties" on properties
  for all using (is_admin()) with check (is_admin());

create policy "public read images of published" on property_images
  for select using (
    is_admin() or exists (
      select 1 from properties p where p.id = property_id and p.is_published
    )
  );
create policy "admin write images" on property_images
  for all using (is_admin()) with check (is_admin());

-- Public: may submit an enquiry, never read them
create policy "public create enquiry" on enquiries
  for insert with check (true);
create policy "admin manage enquiries" on enquiries
  for all using (is_admin()) with check (is_admin());

create policy "public read settings" on site_settings
  for select using (true);
create policy "admin update settings" on site_settings
  for update using (is_admin()) with check (is_admin());

-- Private, admin-only details live in their own table so they can never reach visitors.
create table property_private (
  property_id uuid primary key references properties (id) on delete cascade,
  survey_no text,
  private_notes text
);
alter table property_private enable row level security;
create policy "admin only private" on property_private
  for all using (is_admin()) with check (is_admin());

-- ───────────── Storage bucket for photos / brochures ─────────────
insert into storage.buckets (id, name, public)
values ('property-media', 'property-media', true)
on conflict (id) do nothing;

create policy "public read media" on storage.objects
  for select using (bucket_id = 'property-media');
create policy "admin upload media" on storage.objects
  for insert with check (bucket_id = 'property-media' and is_admin());
create policy "admin update media" on storage.objects
  for update using (bucket_id = 'property-media' and is_admin());
create policy "admin delete media" on storage.objects
  for delete using (bucket_id = 'property-media' and is_admin());
