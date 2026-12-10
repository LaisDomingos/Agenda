import { create } from 'zustand'
import { fromKey, type DateKey } from '../lib/dates'
import type { AgendaData } from './agenda'
import type { Goal } from './types'

export type GoalStatus = 'pending' | 'done' | 'missed'

/** Cumprida: sim/não marcada, ou o número chegou no total. */
export const goalDone = (g: Goal) => !g.missed && (g.target === null ? g.done : g.progress >= g.target)
export const goalStatus = (g: Goal): GoalStatus => (g.missed ? 'missed' : goalDone(g) ? 'done' : 'pending')
/** Quanto da meta já foi (0–1); não cumprida sim/não conta 0. */
export const goalShare = (g: Goal) => (g.target === null ? (goalDone(g) ? 1 : 0) : Math.min(1, g.progress / g.target))

export const yearOf = (k: DateKey) => fromKey(k).getFullYear()

export const goalsOfYear = (goals: AgendaData['goals'], year: number) =>
  Object.values(goals)
    .filter((g) => g.year === year)
    .sort((a, b) => a.createdAt - b.createdAt)

/** Ano aberto nas páginas de metas; null = o ano de hoje (acompanha a virada do ano). */
export const useGoalsYear = create<{ year: number | null; setYear: (y: number | null) => void }>((set) => ({
  year: null,
  setYear: (year) => set({ year }),
}))

/**
 * Aviso de ano novo (janeiro inteiro, até anotar ou dispensar):
 * anotar as metas do ano e fechar as do ano anterior que ficaram em aberto.
 */
export function newYearGoals(data: Pick<AgendaData, 'goals' | 'settings' | 'meta'>, today: DateKey) {
  const d = fromKey(today)
  const year = d.getFullYear()
  if (!data.settings.yearGoals || d.getMonth() !== 0 || data.meta.dismissedGoals === year) return null
  const current = goalsOfYear(data.goals, year).length
  const openPrev = goalsOfYear(data.goals, year - 1).filter((g) => goalStatus(g) === 'pending').length
  if (current > 0 && openPrev === 0) return null
  return { year, current, openPrev }
}
