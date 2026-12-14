-- Como cada rotina ficou num dia (RoutineEntry em src/store/types.ts): feita, não feita, pulada, observação.

create table public.routine_entries (
  routine_id uuid not null references public.routines (id) on delete cascade,
  date       date not null,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  done       boolean not null default false,
  missed     boolean not null default false,
  skipped    boolean not null default false,
  note       text not null default '',
  updated_at bigint not null,
  deleted    boolean not null default false,
  synced_at  timestamptz not null default now(),
  primary key (routine_id, date)
);

create index routine_entries_user_synced_idx on public.routine_entries (user_id, synced_at);

create trigger routine_entries_sync_guard
  before insert or update on public.routine_entries
  for each row execute function public.agenda_sync_guard();

alter table public.routine_entries enable row level security;

create policy "routine_entries: ler as próprias" on public.routine_entries
  for select to authenticated using ((select auth.uid()) = user_id);
-- só dá para marcar o dia de uma rotina que é sua
create policy "routine_entries: criar as próprias" on public.routine_entries
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.routines r where r.id = routine_id and r.user_id = (select auth.uid()))
  );
create policy "routine_entries: alterar as próprias" on public.routine_entries
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.routine_entries from anon;
grant select, insert, update on public.routine_entries to authenticated;
