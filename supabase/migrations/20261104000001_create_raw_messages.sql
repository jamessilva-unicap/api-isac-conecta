create table if not exists public.raw_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 5000),
  status text not null default 'pending' check (status in ('pending', 'processed', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists raw_messages_status_created_at_idx
  on public.raw_messages (status, created_at);

alter table public.raw_messages enable row level security;

drop policy if exists "users submit own raw messages" on public.raw_messages;
create policy "users submit own raw messages"
on public.raw_messages for insert to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "moderators read raw messages" on public.raw_messages;
create policy "moderators read raw messages"
on public.raw_messages for select to authenticated
using ((select public.is_moderator()));
