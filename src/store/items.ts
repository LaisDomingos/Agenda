import { useMemo } from 'react'
import { useAgenda, entryKey, type AgendaData } from './agenda'
import type { Routine, RoutineEntry, Task } from './types'
import { toast } from './ui'
import { weekdayOf, type DateKey } from '../lib/dates'

/** O que aparece numa linha do dia: uma tarefa ou uma rotina naquele dia. */
export interface DayItem {
  kind: 'task' | 'routine'
  id: string
  date: DateKey
  title: string
  time: string | null
  endTime: string | null
  note: string
  done: boolean
  /** "não feito": X vermelho, deixa de ser pendente */
  missed: boolean
  skipped: boolean
  carriedFrom: DateKey | null
  createdAt: number
}

export type ItemStatus = 'pending' | 'done' | 'missed'
export const statusOf = (i: DayItem): ItemStatus => (i.done ? 'done' : i.missed ? 'missed' : 'pending')

export const itemKey = (i: DayItem) => `${i.kind}:${i.id}`
export const isPending = (i: DayItem) => !i.done && !i.missed && !i.skipped

export function routineOn(r: Routine, date: DateKey): boolean {
  return r.startDate <= date && (!r.endDate || date <= r.endDate) && r.weekdays.includes(weekdayOf(date))
}

/** Só espaços ou linhas em branco é o mesmo que não ter observação. */
const cleanNote = (note = '') => (note.trim() ? note : '')

export function taskItem(t: Task): DayItem {
  return {
    kind: 'task',
    id: t.id,
    date: t.date,
    title: t.title,
    time: t.time,
    endTime: t.time ? (t.endTime ?? null) : null,
    note: cleanNote(t.note),
    done: t.done,
    missed: !t.done && !!t.missed,
    skipped: false,
    carriedFrom: t.carriedFrom,
    createdAt: t.createdAt,
  }
}

export function routineItem(r: Routine, date: DateKey, e?: RoutineEntry): DayItem {
  return {
    kind: 'routine',
    id: r.id,
    date,
    title: r.title,
    time: r.time,
    endTime: r.time ? (r.endTime ?? null) : null,
    note: cleanNote(e?.note),
    done: !!e?.done,
    missed: !e?.done && !!e?.missed,
    skipped: !!e?.skipped,
    carriedFrom: null,
    createdAt: r.createdAt,
  }
}

const byDateCache = new WeakMap<Record<string, Task>, Map<DateKey, Task[]>>()
function tasksByDate(tasks: Record<string, Task>): Map<DateKey, Task[]> {
  let idx = byDateCache.get(tasks)
  if (!idx) {
    idx = new Map()
    for (const t of Object.values(tasks)) {
      const list = idx.get(t.date)
      if (list) list.push(t)
      else idx.set(t.date, [t])
    }
    byDateCache.set(tasks, idx)
  }
  return idx
}

// Com horário primeiro (em ordem), depois rotina, depois o resto na ordem em que foi escrito.
function compareItems(a: DayItem, b: DayItem): number {
  if (a.time && b.time) return a.time.localeCompare(b.time) || (a.endTime ?? '').localeCompare(b.endTime ?? '') || a.createdAt - b.createdAt
  if (a.time) return -1
  if (b.time) return 1
  if (a.kind !== b.kind) return a.kind === 'routine' ? -1 : 1
  return a.createdAt - b.createdAt
}

export function buildDayItems(data: Pick<AgendaData, 'tasks' | 'routines' | 'entries'>, date: DateKey): DayItem[] {
  const list: DayItem[] = []
  for (const r of Object.values(data.routines)) {
    if (routineOn(r, date)) list.push(routineItem(r, date, data.entries[entryKey(r.id, date)]))
  }
  for (const t of tasksByDate(data.tasks).get(date) ?? []) list.push(taskItem(t))
  return list.sort(compareItems)
}

/** As linhas que aparecem no dia. Rotina pulada sai da página (o Balanço ainda a conta, por buildDayItems). */
export function useDayItems(date: DateKey): DayItem[] {
  const tasks = useAgenda((s) => s.tasks)
  const routines = useAgenda((s) => s.routines)
  const entries = useAgenda((s) => s.entries)
  return useMemo(() => buildDayItems({ tasks, routines, entries }, date).filter((i) => !i.skipped), [tasks, routines, entries, date])
}

export function dayStats(items: DayItem[]) {
  const counted = items.filter((i) => !i.skipped)
  const done = counted.filter((i) => i.done).length
  const missed = counted.filter((i) => i.missed).length
  return { total: counted.length, done, missed, pending: counted.length - done - missed }
}

// ---- ações sobre uma linha (tarefa ou rotina) ----
const S = () => useAgenda.getState()

export function setItemStatus(item: DayItem, status: ItemStatus) {
  const patch = { done: status === 'done', missed: status === 'missed' }
  if (item.kind === 'task') S().updateTask(item.id, patch)
  else S().setEntry(item.id, item.date, { ...patch, skipped: false })
  if (status !== 'pending') navigator.vibrate?.(status === 'done' ? 12 : [8, 40, 8])
}

export const setItemDone = (item: DayItem, done: boolean) => setItemStatus(item, done ? 'done' : 'pending')

/** Toque na caixinha: a fazer → feito (✓ verde) → não feito (✗ vermelho) → a fazer */
const NEXT: Record<ItemStatus, ItemStatus> = { pending: 'done', done: 'missed', missed: 'pending' }
export const toggleItem = (item: DayItem) => setItemStatus(item, NEXT[statusOf(item)])

export function setItemTitle(item: DayItem, title: string) {
  if (item.kind === 'task') S().updateTask(item.id, { title })
  else S().updateRoutine(item.id, { title })
}

/** início e fim; sem início não há fim */
export function setItemTime(item: DayItem, time: string | null, endTime: string | null = null) {
  const patch = { time, endTime: time ? endTime : null }
  if (item.kind === 'task') S().updateTask(item.id, patch)
  else S().updateRoutine(item.id, patch)
}

export function setItemNote(item: DayItem, text: string) {
  const note = cleanNote(text)
  if (item.kind === 'task') S().updateTask(item.id, { note })
  else S().setEntry(item.id, item.date, { note })
}

/** Tira a rotina deste dia; como a linha some, o aviso permite desfazer. */
export function skipWithUndo(item: DayItem) {
  if (item.kind !== 'routine') return
  const { id, date, done, missed } = item
  S().setEntry(id, date, { skipped: true, done: false, missed: false })
  toast(`“${item.title}” saiu deste dia`, { label: 'Desfazer', run: () => S().setEntry(id, date, { skipped: false, done, missed }) })
}

export function deleteTaskWithUndo(id: string) {
  const task = S().tasks[id]
  if (!task) return
  S().deleteTask(id)
  toast('Tarefa apagada', { label: 'Desfazer', run: () => S().restoreTask(task) })
}
