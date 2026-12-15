create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

create policy "Public can read tasks"
  on public.tasks
  for select
  to anon, authenticated
  using (true);

create policy "Public can add tasks"
  on public.tasks
  for insert
  to anon, authenticated
  with check (true);

grant select, insert on public.tasks to anon, authenticated;

insert into public.tasks (title)
values
  ('Planejar a semana'),
  ('Organizar o espaço de estudo'),
  ('Concluir uma tarefa importante');
