import type { DateKey } from '../lib/dates'
import { DEFAULT_META, DEFAULT_SETTINGS } from '../store/agenda'
import type { Goal, Meta, Routine, RoutineEntry, Settings, Task } from '../store/types'

/** Tabelas no Supabase, na ordem em que as mudanças sobem (rotina antes do dia da rotina). */
export const TABLES = ['routines', 'routine_entries', 'tasks', 'goals', 'week_notes', 'user_state'] as const
export type Table = (typeof TABLES)[number]

/** Colunas que identificam a linha (para o upsert). */
export const CONFLICT: Record<Table, string> = {
  routines: 'id',
  routine_entries: 'routine_id,date',
  tasks: 'id',
  goals: 'id',
  week_notes: 'user_id,week',
  user_state: 'user_id,kind',
}

/** Linha como vai e volta do banco. Só as colunas que o app escreve. */
export type Row = Record<string, unknown> & { updated_at: number; deleted?: boolean }

/** Chave local de uma linha (a mesma usada nos Records do store). */
export function rowKey(table: Table, row: Row): string {
  switch (table) {
    case 'routine_entries':
      return `${row.routine_id as string}|${row.date as string}`
    case 'week_notes':
      return row.week as string
    case 'user_state':
      return row.kind as string
    default:
      return row.id as string
  }
}

export const taskToRow = (t: Task, userId: string, v: number, deleted = false): Row => ({
  id: t.id,
  user_id: userId,
  date: t.date,
  title: t.title,
  time: t.time,
  end_time: t.time ? (t.endTime ?? null) : null,
  note: t.note,
  done: t.done,
  missed: !!t.missed,
  carried_from: t.carriedFrom,
  created_at: t.createdAt,
  updated_at: v,
  deleted,
})

export const rowToTask = (r: Row): Task => ({
  id: r.id as string,
  date: r.date as DateKey,
  title: r.title as string,
  time: (r.time as string | null) ?? null,
  endTime: (r.end_time as string | null) ?? null,
  note: (r.note as string) ?? '',
  done: !!r.done,
  missed: !!r.missed,
  carriedFrom: (r.carried_from as DateKey | null) ?? null,
  createdAt: Number(r.created_at),
  updatedAt: Number(r.updated_at),
})

export const routineToRow = (x: Routine, userId: string, v: number, deleted = false): Row => ({
  id: x.id,
  user_id: userId,
  title: x.title,
  time: x.time,
  end_time: x.time ? (x.endTime ?? null) : null,
  weekdays: x.weekdays,
  start_date: x.startDate,
  end_date: x.endDate,
  created_at: x.createdAt,
  updated_at: v,
  deleted,
})

export const rowToRoutine = (r: Row): Routine => ({
  id: r.id as string,
  title: r.title as string,
  time: (r.time as string | null) ?? null,
  endTime: (r.end_time as string | null) ?? null,
  weekdays: ((r.weekdays as number[]) ?? []).map(Number),
  startDate: r.start_date as DateKey,
  endDate: (r.end_date as DateKey | null) ?? null,
  createdAt: Number(r.created_at),
  updatedAt: Number(r.updated_at),
})

export function entryToRow(key: string, e: RoutineEntry, userId: string, v: number, deleted = false): Row {
  const [routineId, date] = key.split('|')
  return {
    routine_id: routineId,
    date,
    user_id: userId,
    done: e.done,
    missed: !!e.missed,
    skipped: e.skipped,
    note: e.note,
    updated_at: v,
    deleted,
  }
}

export const rowToEntry = (r: Row): RoutineEntry => ({
  done: !!r.done,
  missed: !!r.missed,
  skipped: !!r.skipped,
  note: (r.note as string) ?? '',
  updatedAt: Number(r.updated_at),
})

export const goalToRow = (g: Goal, userId: string, v: number, deleted = false): Row => ({
  id: g.id,
  user_id: userId,
  year: g.year,
  title: g.title,
  target: g.target,
  progress: g.progress,
  done: g.done,
  missed: !!g.missed,
  note: g.note,
  created_at: g.createdAt,
  updated_at: v,
  deleted,
})

export const rowToGoal = (r: Row): Goal => ({
  id: r.id as string,
  year: Number(r.year),
  title: r.title as string,
  target: r.target === null || r.target === undefined ? null : Number(r.target),
  progress: Number(r.progress ?? 0),
  done: !!r.done,
  missed: !!r.missed,
  note: (r.note as string) ?? '',
  createdAt: Number(r.created_at),
  updatedAt: Number(r.updated_at),
})

export const weekNoteToRow = (week: DateKey, text: string, userId: string, v: number): Row => ({
  user_id: userId,
  week,
  text,
  updated_at: v,
})

export const stateToRow = (kind: 'settings' | 'meta', data: Settings | Meta, userId: string, v: number): Row => ({
  user_id: userId,
  kind,
  data,
  updated_at: v,
})

export const rowToSettings = (r: Row): Settings => ({ ...DEFAULT_SETTINGS, ...(r.data as Partial<Settings>) })
export const rowToMeta = (r: Row): Meta => ({ ...DEFAULT_META, ...(r.data as Partial<Meta>) })
