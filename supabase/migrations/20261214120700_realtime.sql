-- Avisa os outros aparelhos abertos quando algo muda (Supabase Realtime).
-- O Realtime respeita o RLS: cada pessoa só recebe as mudanças das próprias linhas.

alter publication supabase_realtime add table
  public.tasks,
  public.routines,
  public.routine_entries,
  public.week_notes,
  public.goals,
  public.user_state;
