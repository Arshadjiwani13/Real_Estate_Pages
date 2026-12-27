-- 0005: land records (7/12, 8A, maps) kept in a private storage bucket.
-- They can be opened only from a listing's private link, never from a public listing. Safe to run more than once.

insert into storage.buckets (id, name, public)
values ('property-docs', 'property-docs', false)
on conflict (id) do update set public = false;

create table if not exists property_documents (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties (id) on delete cascade,
  kind text not null default '7/12' check (kind in ('7/12', '8A', 'map', 'other')),
  label text check (char_length(label) <= 120),
  storage_path text not null unique,
  mime text,
  share boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists property_documents_property on property_documents (property_id, sort_order);

-- True only for a listing that is shared by private link (published, not on the public list).
-- Security definer because visitors cannot read link-only listings directly.
create or replace function is_private_listing(pid uuid)
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from properties p where p.id = pid and p.is_published and p.is_unlisted);
$$;
revoke all on function is_private_listing(uuid) from public;
grant execute on function is_private_listing(uuid) to anon, authenticated;

alter table property_documents enable row level security;
drop policy if exists "admin manage documents" on property_documents;
create policy "admin manage documents" on property_documents
  for all using (is_admin()) with check (is_admin());
drop policy if exists "private link reads shared documents" on property_documents;
create policy "private link reads shared documents" on property_documents
  for select using (share and is_private_listing(property_id));

drop policy if exists "admin read docs" on storage.objects;
drop policy if exists "admin upload docs" on storage.objects;
drop policy if exists "admin update docs" on storage.objects;
drop policy if exists "admin delete docs" on storage.objects;
drop policy if exists "private link reads shared docs" on storage.objects;
create policy "admin read docs" on storage.objects
  for select using (bucket_id = 'property-docs' and is_admin());
create policy "admin upload docs" on storage.objects
  for insert with check (bucket_id = 'property-docs' and is_admin());
create policy "admin update docs" on storage.objects
  for update using (bucket_id = 'property-docs' and is_admin());
create policy "admin delete docs" on storage.objects
  for delete using (bucket_id = 'property-docs' and is_admin());
-- Lets the site make a short-lived download link for a shared document of a private-link listing.
create policy "private link reads shared docs" on storage.objects
  for select using (
    bucket_id = 'property-docs'
    and exists (select 1 from property_documents d where d.storage_path = name and d.share and is_private_listing(d.property_id))
  );
