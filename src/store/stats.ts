import { useMemo } from 'react'
import { create } from 'zustand'
import { endOfMonth, format, startOfMonth } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { cap, daysOfWeek, fromKey, shiftDay, toKey, weekOf, weekRange, type DateKey } from '../lib/dates'
import { useAgenda } from './agenda'
import { buildDayItems, routineOn } from './items'
import { entryKey } from './agenda'

export type StatsKind = 'semana' | 'mes'

/** Período do balanço: a semana ou o mês que contém `anchor`. */
interface StatsPeriodState {
  kind: StatsKind
  /** null = hoje (acompanha a virada do dia/mês/ano) */
  anchor: DateKey | null
  setKind: (kind: StatsKind) => void
  shift: (dir: 1 | -1, today: DateKey) => void
  reset: () => void
}

export const useStatsPeriod = create<StatsPeriodState>((set, get) => ({
  kind: 'semana',
  anchor: null,
  setKind: (kind) => set({ kind }),
  shift: (dir, today) => {
    const { kind } = get()
    const anchor = get().anchor ?? today
    if (kind === 'semana') return set({ anchor: shiftDay(anchor, 7 * dir) })
    const d = fromKey(anchor)
    set({ anchor: toKey(new Date(d.getFullYear(), d.getMonth() + dir, 1)) })
  },
  reset: () => set({ anchor: null }),
}))

export function periodDays(kind: StatsKind, anchor: DateKey): DateKey[] {
  if (kind === 'semana') return daysOfWeek(weekOf(anchor))
  const first = toKey(startOfMonth(fromKey(anchor)))
  const last = toKey(endOfMonth(fromKey(anchor)))
  const days: DateKey[] = []
  for (let d = first; d <= last; d = shiftDay(d, 1)) days.push(d)
  return days
}

export function periodLabel(kind: StatsKind, anchor: DateKey): string {
  if (kind === 'semana') return weekRange(weekOf(anchor))
  return cap(format(fromKey(anchor), "MMMM 'de' yyyy", { locale: ptBR }))
}

export interface DayCount {
  date: DateKey
  done: number
  missed: number
  pending: number
  skipped: number
  /** dia ainda não chegou: o que tem é só planejado */
  future: boolean
}

export interface RoutineCount {
  id: string
  title: string
  done: number
  missed: number
  pending: number
  skipped: number
  /** dias em que a rotina entrou (até hoje) */
  days: number
}

export interface PeriodStats {
  days: DayCount[]
  /** só dias até hoje */
  done: number
  missed: number
  pending: number
  skipped: number
  /** feitas ÷ (feitas + não feitas + pendentes), dias até hoje; null sem nada anotado */
  rate: number | null
  /** dias (até hoje) com algo anotado e tudo feito */
  perfectDays: number
  activeDays: number
  routines: RoutineCount[]
}

export function usePeriodStats(kind: StatsKind, anchor: DateKey, today: DateKey): PeriodStats {
  const tasks = useAgenda((s) => s.tasks)
  const routines = useAgenda((s) => s.routines)
  const entries = useAgenda((s) => s.entries)

  return useMemo(() => {
    const data = { tasks, routines, entries }
    const days: DayCount[] = periodDays(kind, anchor).map((date) => {
      const items = buildDayItems(data, date)
      const c = { date, done: 0, missed: 0, pending: 0, skipped: 0, future: date > today }
      for (const i of items) {
        if (i.skipped) c.skipped++
        else if (i.done) c.done++
        else if (i.missed) c.missed++
        else c.pending++
      }
      return c
    })

    const past = days.filter((d) => !d.future)
    const sum = (k: 'done' | 'missed' | 'pending' | 'skipped') => past.reduce((n, d) => n + d[k], 0)
    const done = sum('done')
    const missed = sum('missed')
    const pending = sum('pending')
    const counted = done + missed + pending
    const active = past.filter((d) => d.done + d.missed + d.pending > 0)

    const routineCounts: RoutineCount[] = Object.values(routines)
      .map((r) => {
        const c: RoutineCount = { id: r.id, title: r.title, done: 0, missed: 0, pending: 0, skipped: 0, days: 0 }
        for (const d of past) {
          if (!routineOn(r, d.date)) continue
          c.days++
          const e = entries[entryKey(r.id, d.date)]
          if (e?.skipped) c.skipped++
          else if (e?.done) c.done++
          else if (e?.missed) c.missed++
          else c.pending++
        }
        return c
      })
      .filter((c) => c.days > 0)
      .sort((a, b) => rateOf(b) - rateOf(a) || a.title.localeCompare(b.title))

    return {
      days,
      done,
      missed,
      pending,
      skipped: sum('skipped'),
      rate: counted ? done / counted : null,
      perfectDays: active.filter((d) => d.pending === 0 && d.missed === 0).length,
      activeDays: active.length,
      routines: routineCounts,
    }
  }, [tasks, routines, entries, kind, anchor, today])
}

export const rateOf = (c: { done: number; missed: number; pending: number }) => {
  const n = c.done + c.missed + c.pending
  return n ? c.done / n : 0
}

/** Dias seguidos (terminando ontem ou hoje) com algo anotado e tudo feito. */
export function useStreak(today: DateKey): number {
  const tasks = useAgenda((s) => s.tasks)
  const routines = useAgenda((s) => s.routines)
  const entries = useAgenda((s) => s.entries)
  return useMemo(() => {
    const data = { tasks, routines, entries }
    const perfect = (date: DateKey) => {
      const items = buildDayItems(data, date).filter((i) => !i.skipped)
      return items.length > 0 && items.every((i) => i.done)
    }
    // hoje ainda está em andamento: só conta se já estiver completo
    let d = perfect(today) ? today : shiftDay(today, -1)
    let n = 0
    while (n < 366 && perfect(d)) {
      n++
      d = shiftDay(d, -1)
    }
    return n
  }, [tasks, routines, entries, today])
}
