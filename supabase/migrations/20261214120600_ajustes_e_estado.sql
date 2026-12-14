-- Ajustes (Settings) e estado dos avisos (Meta) de cada pessoa, guardados como JSON.
-- São duas linhas por pessoa (kind = 'settings' e kind = 'meta'), para que mudar um
-- não atropele uma mudança no outro feita em outro aparelho.

create table public.user_state (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('settings', 'meta')),
  data       jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at bigint not null,
  synced_at  timestamptz not null default now(),
  primary key (user_id, kind)
);

create index user_state_user_synced_idx on public.user_state (user_id, synced_at);

create trigger user_state_sync_guard
  before insert or update on public.user_state
  for each row execute function public.agenda_sync_guard();

alter table public.user_state enable row level security;

create policy "user_state: ler o próprio" on public.user_state
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "user_state: criar o próprio" on public.user_state
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user_state: alterar o próprio" on public.user_state
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.user_state from anon;
grant select, insert, update on public.user_state to authenticated;
