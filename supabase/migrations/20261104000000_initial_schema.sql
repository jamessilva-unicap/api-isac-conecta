create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 2 and 80),
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  phone text,
  avatar_url text,
  bio text,
  role text not null default 'member' check (role in ('member', 'moderator', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists email text not null default '',
  add column if not exists name text not null default '',
  add column if not exists phone text,
  add column if not exists avatar_url text,
  add column if not exists bio text,
  add column if not exists role text not null default 'member',
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  description text check (description is null or char_length(description) <= 2000),
  category_id uuid references public.categories(id) on delete set null,
  cnpj text,
  address text check (address is null or char_length(address) <= 200),
  phone text check (phone is null or char_length(phone) <= 30),
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shops
  add column if not exists user_id uuid references public.profiles(id) on delete cascade,
  add column if not exists name text not null default '',
  add column if not exists description text,
  add column if not exists category_id uuid references public.categories(id) on delete set null,
  add column if not exists cnpj text,
  add column if not exists address text,
  add column if not exists phone text,
  add column if not exists logo_url text,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

create unique index if not exists shops_user_id_unique_idx
  on public.shops (user_id);

create table if not exists public.ads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text check (description is null or char_length(description) <= 2000),
  price numeric(12, 2) check (price is null or price >= 0),
  contact_phone text check (contact_phone is null or char_length(contact_phone) <= 30),
  location text check (location is null or char_length(location) <= 160),
  category_id uuid not null references public.categories(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'active', 'rejected')),
  is_verified boolean not null default false,
  is_highlighted boolean not null default false,
  raw_message_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.ads
  add column if not exists user_id uuid references public.profiles(id) on delete cascade,
  add column if not exists is_verified boolean not null default false;

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  ad_id uuid not null references public.ads(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in ('spam', 'fraud', 'inappropriate', 'expired')),
  description text check (description is null or char_length(description) <= 140),
  status text not null default 'pending' check (status in ('pending', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists ads_status_created_at_idx on public.ads (status, created_at desc);
create index if not exists ads_user_id_created_at_idx on public.ads (user_id, created_at desc);
create index if not exists reports_ad_id_idx on public.reports (ad_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists shops_set_updated_at on public.shops;
create trigger shops_set_updated_at
before update on public.shops
for each row execute function public.set_updated_at();

drop trigger if exists ads_set_updated_at on public.ads;
create trigger ads_set_updated_at
before update on public.ads
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_moderator()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role in ('moderator', 'admin')
  );
$$;

revoke all on function public.is_moderator() from public;
grant execute on function public.is_moderator() to anon, authenticated;

alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.shops enable row level security;
alter table public.ads enable row level security;
alter table public.reports enable row level security;

drop policy if exists "categories are readable" on public.categories;
create policy "categories are readable"
on public.categories for select to anon, authenticated
using (true);

drop policy if exists "moderators manage categories" on public.categories;
create policy "moderators manage categories"
on public.categories for all to authenticated
using ((select public.is_moderator()))
with check ((select public.is_moderator()));

drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_moderator()));

drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

revoke update on public.profiles from authenticated;
grant update (email, name, phone, avatar_url, bio) on public.profiles to authenticated;

drop policy if exists "users manage own shop" on public.shops;
create policy "users manage own shop"
on public.shops for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "public reads approved ads" on public.ads;
drop policy if exists "public reads active ads" on public.ads;
create policy "public reads active ads"
on public.ads for select to anon, authenticated
using (
  status = 'active'
  or user_id = (select auth.uid())
  or (select public.is_moderator())
);

drop policy if exists "users create own pending ads" on public.ads;
create policy "users create own pending ads"
on public.ads for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and is_verified = false
);

drop policy if exists "users update own ads" on public.ads;
create policy "users update own ads"
on public.ads for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and status = 'pending'
  and is_verified = false
);

drop policy if exists "moderators update ads" on public.ads;
create policy "moderators update ads"
on public.ads for update to authenticated
using ((select public.is_moderator()))
with check ((select public.is_moderator()));

drop policy if exists "users delete own ads" on public.ads;
create policy "users delete own ads"
on public.ads for delete to authenticated
using (user_id = (select auth.uid()) or (select public.is_moderator()));

drop policy if exists "users submit reports" on public.reports;
create policy "users submit reports"
on public.reports for insert to authenticated
with check (
  reporter_id = (select auth.uid())
  and exists (
    select 1
    from public.ads
    where id = ad_id and status = 'active'
  )
);

drop policy if exists "users and moderators read reports" on public.reports;
create policy "users and moderators read reports"
on public.reports for select to authenticated
using (reporter_id = (select auth.uid()) or (select public.is_moderator()));

drop policy if exists "moderators manage reports" on public.reports;
create policy "moderators manage reports"
on public.reports for update to authenticated
using ((select public.is_moderator()))
with check ((select public.is_moderator()));

drop policy if exists "moderators delete reports" on public.reports;
create policy "moderators delete reports"
on public.reports for delete to authenticated
using ((select public.is_moderator()));

grant select on public.categories to anon, authenticated;
grant select on public.ads to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.shops, public.ads, public.reports to authenticated;
grant usage, select on all sequences in schema public to authenticated;
