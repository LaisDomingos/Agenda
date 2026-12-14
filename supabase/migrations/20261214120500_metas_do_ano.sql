-- Metas do ano (Goal em src/store/types.ts): sim/não (target nulo) ou com número.

create table public.goals (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  year       smallint not null,
  title      text not null default '',
  target     integer check (target is null or target >= 1),
  progress   integer not null default 0 check (progress >= 0),
  done       boolean not null default false,
  missed     boolean not null default false,
  note       text not null default '',
  created_at bigint not null,
  updated_at bigint not null,
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now()
);

create index goals_user_synced_idx on public.goals (user_id, synced_at);

create trigger goals_sync_guard
  before insert or update on public.goals
  for each row execute function public.agenda_sync_guard();

alter table public.goals enable row level security;

create policy "goals: ler as próprias" on public.goals
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "goals: criar as próprias" on public.goals
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "goals: alterar as próprias" on public.goals
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.goals from anon;
grant select, insert, update on public.goals to authenticated;
