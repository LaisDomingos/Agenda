-- Tarefas do dia (Task em src/store/types.ts).
-- Apagar é marcar deleted = true, para o apagamento chegar aos outros aparelhos.

create table public.tasks (
  id           uuid primary key,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date         date not null,
  title        text not null default '',
  time         text check (time ~ '^\d{2}:\d{2}$'),
  end_time     text check (end_time ~ '^\d{2}:\d{2}$'),
  note         text not null default '',
  done         boolean not null default false,
  missed       boolean not null default false,
  carried_from date,
  created_at   bigint not null,
  updated_at   bigint not null,
  deleted      boolean not null default false,
  synced_at    timestamptz not null default now()
);

create index tasks_user_synced_idx on public.tasks (user_id, synced_at);

create trigger tasks_sync_guard
  before insert or update on public.tasks
  for each row execute function public.agenda_sync_guard();

alter table public.tasks enable row level security;

create policy "tasks: ler as próprias" on public.tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks: criar as próprias" on public.tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks: alterar as próprias" on public.tasks
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.tasks from anon;
grant select, insert, update on public.tasks to authenticated;
