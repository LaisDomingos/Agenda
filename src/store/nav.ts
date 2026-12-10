import { create } from 'zustand'
import { shiftDay, todayKey, weekdayOf, weekOf, type DateKey } from '../lib/dates'
import { SPREAD_QUERY } from '../lib/hooks'
import type { SpreadView } from './types'

export type { SpreadView }

// Páginas do caderno. No livro aberto (telas largas) a semana pode ser vista de dois jeitos:
//  - 'semana': a semana inteira numa dupla de páginas;
//  - 'dias':   um dia por página (seg | ter, qua | qui, sex | sáb+dom), 3 duplas por semana.
// No celular cada semana tem uma página de visão geral e uma página por dia.
export type PageKey =
  | { t: 'week'; week: DateKey }
  | { t: 'days'; date: DateKey }
  | { t: 'overview'; week: DateKey }
  | { t: 'day'; date: DateKey }
  | { t: 'goals' }
  | { t: 'routine' }
  | { t: 'stats' }
  | { t: 'settings' }

export type Mode = 'spread' | 'single'
export type Dir = 1 | -1

/** Primeiro dia (página da esquerda) da dupla que contém a data: segunda, quarta ou sexta. */
export function daysSpreadStart(date: DateKey): DateKey {
  const wd = weekdayOf(date)
  if (wd === 0) return shiftDay(date, -2) // domingo → sexta
  if (wd === 6) return shiftDay(date, -1) // sábado → sexta
  return shiftDay(date, -((wd - 1) % 2)) // ter→seg, qui→qua, sex fica
}

export function pageId(k: PageKey): string {
  switch (k.t) {
    case 'week':
    case 'overview':
      return `${k.t}:${k.week}`
    case 'day':
      return `day:${k.date}`
    case 'days':
      return `days:${k.date}`
    default:
      return k.t
  }
}

export const isAgendaPage = (k: PageKey) => k.t === 'week' || k.t === 'overview' || k.t === 'day' || k.t === 'days'

function order(k: PageKey): [number, string, number] {
  switch (k.t) {
    case 'week':
    case 'overview':
      return [0, k.week, 0]
    case 'day':
    case 'days':
      return [0, weekOf(k.date), ((weekdayOf(k.date) + 6) % 7) + 1]
    case 'goals':
      return [1, '', 0]
    case 'routine':
      return [2, '', 0]
    case 'stats':
      return [3, '', 0]
    case 'settings':
      return [4, '', 0]
  }
}

/** Ordem física das páginas: semanas em sequência, depois as abas de rotina e ajustes no fim. */
export function comparePages(a: PageKey, b: PageKey): number {
  const [a0, a1, a2] = order(a)
  const [b0, b1, b2] = order(b)
  return a0 - b0 || (a1 < b1 ? -1 : a1 > b1 ? 1 : 0) || a2 - b2
}

/** Converte a página para o formato do livro atual (aberto em dupla ou página única). */
export function adaptPage(k: PageKey, mode: Mode, view: SpreadView, today = todayKey()): PageKey {
  // semana → um dia: hoje, se for a semana atual; senão a segunda
  const dayIn = (week: DateKey) => (weekOf(today) === week ? today : week)
  if (mode === 'spread' && view === 'semana') {
    if (k.t === 'overview') return { t: 'week', week: k.week }
    if (k.t === 'day' || k.t === 'days') return { t: 'week', week: weekOf(k.date) }
    return k
  }
  if (mode === 'spread') {
    if (k.t === 'week' || k.t === 'overview') return { t: 'days', date: daysSpreadStart(dayIn(k.week)) }
    if (k.t === 'day') return { t: 'days', date: daysSpreadStart(k.date) }
    return k
  }
  if (k.t === 'week') return weekOf(today) === k.week ? { t: 'day', date: today } : { t: 'overview', week: k.week }
  if (k.t === 'days') {
    const start = k.date
    const inSpread = today >= start && today <= shiftDay(start, weekdayOf(start) === 5 ? 2 : 1)
    return { t: 'day', date: inSpread ? today : start }
  }
  return k
}

export function neighborPage(k: PageKey, dir: Dir, mode: Mode, view: SpreadView, lastAgenda: PageKey): PageKey | null {
  switch (k.t) {
    case 'week':
      return { t: 'week', week: shiftDay(k.week, 7 * dir) }
    case 'days': {
      // seg → qua → sex → seg seguinte (e de volta)
      const wd = weekdayOf(k.date)
      const step = dir === 1 ? (wd === 5 ? 3 : 2) : wd === 1 ? -3 : -2
      return { t: 'days', date: shiftDay(k.date, step) }
    }
    case 'overview':
      return dir === 1 ? { t: 'day', date: k.week } : { t: 'day', date: shiftDay(k.week, -1) }
    case 'day':
      // dia a dia: de domingo vira direto para a segunda seguinte (a visão da semana fica na divisória "Semana")
      return { t: 'day', date: shiftDay(k.date, dir) }
    case 'goals':
      return dir === 1 ? { t: 'routine' } : adaptPage(lastAgenda, mode, view)
    case 'routine':
      return dir === 1 ? { t: 'stats' } : { t: 'goals' }
    case 'stats':
      return dir === 1 ? { t: 'settings' } : { t: 'routine' }
    case 'settings':
      return dir === 1 ? null : { t: 'stats' }
  }
}

export const todayPage = (mode: Mode, view: SpreadView, today = todayKey()): PageKey =>
  mode === 'single' ? { t: 'day', date: today } : view === 'dias' ? { t: 'days', date: daysSpreadStart(today) } : { t: 'week', week: weekOf(today) }

export const weekPage = (week: DateKey, mode: Mode, view: SpreadView, today = todayKey()): PageKey =>
  mode === 'single'
    ? { t: 'overview', week }
    : view === 'dias'
      ? { t: 'days', date: daysSpreadStart(weekOf(today) === week ? today : week) }
      : { t: 'week', week }

interface NavState {
  mode: Mode
  /** como o livro aberto mostra a semana (vem dos ajustes) */
  view: SpreadView
  page: PageKey
  /** última página da agenda (para voltar das abas de rotina/ajustes) */
  lastAgenda: PageKey
  go: (page: PageKey) => void
  setMode: (mode: Mode) => void
  setView: (view: SpreadView) => void
}

const initialMode: Mode = window.matchMedia(SPREAD_QUERY).matches ? 'spread' : 'single'

export const useNav = create<NavState>((set, get) => ({
  mode: initialMode,
  view: 'semana',
  page: todayPage(initialMode, 'semana'),
  lastAgenda: todayPage(initialMode, 'semana'),
  go: (page) => set(isAgendaPage(page) ? { page, lastAgenda: page } : { page }),
  setMode: (mode) => {
    const s = get()
    if (s.mode === mode) return
    set({ mode, page: adaptPage(s.page, mode, s.view), lastAgenda: adaptPage(s.lastAgenda, mode, s.view) })
  },
  setView: (view) => {
    const s = get()
    if (s.view === view) return
    set({ view, page: adaptPage(s.page, s.mode, view), lastAgenda: adaptPage(s.lastAgenda, s.mode, view) })
  },
}))

export function flipBy(dir: Dir) {
  const { page, mode, view, lastAgenda, go } = useNav.getState()
  const next = neighborPage(page, dir, mode, view, lastAgenda)
  if (next) go(next)
}

export const goToday = () => {
  const { mode, view, go } = useNav.getState()
  go(todayPage(mode, view))
}

export const goWeek = (week: DateKey) => {
  const { mode, view, go } = useNav.getState()
  go(weekPage(week, mode, view))
}

export const goDay = (date: DateKey) => {
  const { mode, view, go } = useNav.getState()
  go(mode === 'single' ? { t: 'day', date } : view === 'dias' ? { t: 'days', date: daysSpreadStart(date) } : { t: 'week', week: weekOf(date) })
}

export const goAgenda = () => {
  const { lastAgenda, go } = useNav.getState()
  go(lastAgenda)
}
