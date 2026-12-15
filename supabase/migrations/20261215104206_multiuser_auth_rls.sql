create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  avatar_url text,
  preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_planner_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb check (jsonb_typeof(state) = 'object'),
  updated_at timestamptz not null default now()
);

alter table public.tasks
  add column user_id uuid references auth.users (id) on delete cascade;

alter table public.tasks
  alter column user_id set default auth.uid();

create index tasks_user_id_created_at_idx
  on public.tasks (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.user_planner_state enable row level security;
alter table public.tasks enable row level security;

drop policy if exists "Public can read tasks" on public.tasks;
drop policy if exists "Public can add tasks" on public.tasks;

do $$
declare
  policy_row record;
begin
  for policy_row in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'tasks'
  loop
    execute format('drop policy %I on public.tasks', policy_row.policyname);
  end loop;
end
$$;

create policy "Users can read their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "Users can create their own profile"
  on public.profiles
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can read their own planner state"
  on public.user_planner_state
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own planner state"
  on public.user_planner_state
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own planner state"
  on public.user_planner_state
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own planner state"
  on public.user_planner_state
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read their own tasks"
  on public.tasks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own tasks"
  on public.tasks
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own tasks"
  on public.tasks
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own tasks"
  on public.tasks
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        'Nova pessoa'
      ),
      120
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$function$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_user_profile();

revoke all on public.profiles, public.user_planner_state, public.tasks from anon;
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.user_planner_state to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
