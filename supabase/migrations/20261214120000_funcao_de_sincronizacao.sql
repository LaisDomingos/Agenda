-- Função usada por todas as tabelas da agenda na sincronização entre aparelhos.
--
-- Cada linha tem:
--   updated_at  bigint       momento da mudança no aparelho (ms desde 1970), usado para decidir quem vence
--   synced_at   timestamptz  momento em que a linha chegou no servidor, usado pelos aparelhos para buscar
--                            "o que mudou desde a última vez"
--
-- Regras:
--   * numa atualização, se a versão que chegou é mais antiga que a guardada, ela é ignorada
--     (o aparelho que ficou offline não apaga uma mudança mais nova de outro aparelho);
--   * ninguém troca o dono (user_id) de uma linha.

create or replace function public.agenda_sync_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if new.user_id is distinct from old.user_id then
      raise exception 'não é permitido trocar o dono da linha';
    end if;
    if new.updated_at < old.updated_at then
      return null; -- versão mais antiga: mantém a que já está guardada
    end if;
  end if;
  new.synced_at := clock_timestamp();
  return new;
end;
$$;
