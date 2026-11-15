alter table public.raw_messages
  add column if not exists user_id uuid;

alter table public.raw_messages
  add column if not exists content text;

alter table public.raw_messages
  add column if not exists status text not null default 'pending';

alter table public.raw_messages
  add column if not exists created_at timestamptz not null default now();

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'raw_messages'
      and column_name = 'original_text'
  ) then
    execute '
      update public.raw_messages
      set content = original_text
      where content is null
        and original_text is not null
    ';
    alter table public.raw_messages
      alter column original_text drop not null;
  end if;
end
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'raw_messages_status_check'
      and conrelid = 'public.raw_messages'::regclass
  ) then
    alter table public.raw_messages
      add constraint raw_messages_status_check
      check (status in ('pending', 'processed', 'rejected'));
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'raw_messages_user_id_fkey'
      and conrelid = 'public.raw_messages'::regclass
  ) then
    alter table public.raw_messages
      add constraint raw_messages_user_id_fkey
      foreign key (user_id) references public.profiles(id) on delete cascade;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'raw_messages_content_length_check'
      and conrelid = 'public.raw_messages'::regclass
  ) then
    alter table public.raw_messages
      add constraint raw_messages_content_length_check
      check (
        content is null
        or char_length(btrim(content)) between 1 and 5000
      );
  end if;
end
$$;

notify pgrst, 'reload schema';
