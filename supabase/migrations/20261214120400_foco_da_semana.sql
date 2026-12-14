-- Foco da semana: um texto por semana, identificado pela segunda-feira.
-- Apagar o foco é salvar o texto vazio.

create table public.week_notes (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week       date not null check (extract(isodow from week) = 1),
  text       text not null default '',
  updated_at bigint not null,
  synced_at  timestamptz not null default now(),
  primary key (user_id, week)
);

create index week_notes_user_synced_idx on public.week_notes (user_id, synced_at);

create trigger week_notes_sync_guard
  before insert or update on public.week_notes
  for each row execute function public.agenda_sync_guard();

alter table public.week_notes enable row level security;

create policy "week_notes: ler as próprias" on public.week_notes
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "week_notes: criar as próprias" on public.week_notes
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "week_notes: alterar as próprias" on public.week_notes
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.week_notes from anon;
grant select, insert, update on public.week_notes to authenticated;
