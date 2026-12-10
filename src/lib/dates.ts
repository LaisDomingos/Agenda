import { addDays, format, getISOWeek, parseISO, startOfWeek } from 'date-fns'

/** Dia no formato 'yyyy-MM-dd' (sempre no fuso local). */
export type DateKey = string

export const toKey = (d: Date): DateKey => format(d, 'yyyy-MM-dd')
export const fromKey = (k: DateKey): Date => parseISO(k)
export const todayKey = (): DateKey => toKey(new Date())
export const nowHM = (d = new Date()): string => format(d, 'HH:mm')
export const shiftDay = (k: DateKey, n: number): DateKey => toKey(addDays(fromKey(k), n))
/** Segunda-feira da semana do dia. */
export const weekOf = (k: DateKey): DateKey => toKey(startOfWeek(fromKey(k), { weekStartsOn: 1 }))
export const daysOfWeek = (week: DateKey): DateKey[] => Array.from({ length: 7 }, (_, i) => shiftDay(week, i))
/** 0 = domingo … 6 = sábado */
export const weekdayOf = (k: DateKey): number => fromKey(k).getDay()
export const weekNumber = (week: DateKey): number => getISOWeek(fromKey(week))
export const dayOfMonth = (k: DateKey): number => fromKey(k).getDate()

export const WEEKDAY_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']
export const WEEKDAY = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const WEEKDAY_FULL = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado']
export const WEEKDAY_LETTER = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
/** Ordem da semana na agenda: segunda primeiro. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "9 de dezembro" */
export function dateLong(k: DateKey): string {
  const d = fromKey(k)
  return `${d.getDate()} de ${MONTHS[d.getMonth()]}`
}

/** "7 – 13 de dezembro" ou "29 de dez – 4 de jan" */
export function weekRange(week: DateKey): string {
  const a = fromKey(week)
  const b = fromKey(shiftDay(week, 6))
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} de ${MONTHS[a.getMonth()]}`
  return `${a.getDate()} de ${MONTHS_SHORT[a.getMonth()]} – ${b.getDate()} de ${MONTHS_SHORT[b.getMonth()]}`
}

/** "Dezembro 2026": mês da quinta-feira (o que tem mais dias na semana). */
export function weekMonthLabel(week: DateKey): string {
  const t = fromKey(shiftDay(week, 3))
  return `${cap(MONTHS[t.getMonth()])} ${t.getFullYear()}`
}

/** "hoje", "amanhã", "ontem" ou "qua, 9". */
export function relativeDay(k: DateKey, today: DateKey): string {
  if (k === today) return 'hoje'
  if (k === shiftDay(today, 1)) return 'amanhã'
  if (k === shiftDay(today, -1)) return 'ontem'
  return `${WEEKDAY_SHORT[weekdayOf(k)]}, ${dayOfMonth(k)}`
}

export function weekdaysLabel(days: number[]): string {
  const set = new Set(days)
  if (set.size === 7) return 'todo dia'
  if (set.size === 5 && [1, 2, 3, 4, 5].every((d) => set.has(d))) return 'dias úteis'
  if (set.size === 2 && set.has(0) && set.has(6)) return 'fins de semana'
  return WEEK_ORDER.filter((d) => set.has(d))
    .map((d) => WEEKDAY_SHORT[d])
    .join(', ')
}
