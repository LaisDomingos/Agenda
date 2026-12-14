-- Rotinas: tarefas que entram sozinhas nos dias escolhidos (Routine em src/store/types.ts).

create table public.routines (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title      text not null default '',
  time       text check (time ~ '^\d{2}:\d{2}$'),
  end_time   text check (end_time ~ '^\d{2}:\d{2}$'),
  -- 0 = domingo … 6 = sábado
  weekdays   smallint[] not null default '{}' check (weekdays <@ array[0, 1, 2, 3, 4, 5, 6]::smallint[]),
  start_date date not null,
  end_date   date,
  created_at bigint not null,
  updated_at bigint not null,
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now()
);

create index routines_user_synced_idx on public.routines (user_id, synced_at);

create trigger routines_sync_guard
  before insert or update on public.routines
  for each row execute function public.agenda_sync_guard();

alter table public.routines enable row level security;

create policy "routines: ler as próprias" on public.routines
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "routines: criar as próprias" on public.routines
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "routines: alterar as próprias" on public.routines
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.routines from anon;
grant select, insert, update on public.routines to authenticated;
