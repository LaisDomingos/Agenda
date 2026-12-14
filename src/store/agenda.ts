import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { shiftDay, todayKey, type DateKey } from '../lib/dates'
import { omit, uuid } from '../lib/utils'
import type { CoverColor, Goal, Meta, Routine, RoutineEntry, Settings, Task } from './types'
import { COVER_COLORS } from './types'

export interface AgendaData {
  tasks: Record<string, Task>
  routines: Record<string, Routine>
  /** chave: `${routineId}|${dia}` */
  entries: Record<string, RoutineEntry>
  /** chave: segunda-feira da semana */
  weekNotes: Record<DateKey, string>
  /** metas do ano */
  goals: Record<string, Goal>
  settings: Settings
  meta: Meta
}

type TaskPatch = Partial<Pick<Task, 'title' | 'time' | 'endTime' | 'note' | 'done' | 'missed' | 'date'>>
type RoutinePatch = Partial<Pick<Routine, 'title' | 'time' | 'endTime' | 'weekdays'>>

interface AgendaActions {
  addTask: (date: DateKey, title: string, time?: string | null, endTime?: string | null) => string
  updateTask: (id: string, patch: TaskPatch) => void
  toggleTask: (id: string) => void
  deleteTask: (id: string) => void
  restoreTask: (task: Task) => void
  /** passa a tarefa para outro dia, lembrando de onde veio */
  carryTask: (id: string, to: DateKey) => void
  addRoutine: (input: { title: string; time: string | null; endTime?: string | null; weekdays: number[] }) => string
  updateRoutine: (id: string, patch: RoutinePatch) => void
  /** some a partir de hoje, mas os dias passados continuam com ela */
  endRoutine: (id: string) => void
  /** apaga a rotina de todos os dias */
  deleteRoutine: (id: string) => void
  setEntry: (routineId: string, date: DateKey, patch: Partial<Omit<RoutineEntry, 'updatedAt'>>) => void
  taskToRoutine: (taskId: string) => string | null
  setWeekNote: (week: DateKey, text: string) => void
  addGoal: (year: number, title: string, target: number | null) => string
  updateGoal: (id: string, patch: Partial<Pick<Goal, 'title' | 'target' | 'progress' | 'done' | 'missed' | 'note'>>) => void
  deleteGoal: (id: string) => void
  updateSettings: (patch: Partial<Settings>) => void
  updateMeta: (patch: Partial<Meta>) => void
  replaceAll: (data: Partial<AgendaData>) => void
}

export type AgendaState = AgendaData & AgendaActions

export const DEFAULT_SETTINGS: Settings = {
  dailyReview: true,
  dailyReviewTime: '20:00',
  sundayReminder: true,
  sundayReminderTime: '18:00',
  yearGoals: true,
  cover: 'vinho',
  coverMark: 'gravado',
  paperTone: 'marfim',
  gilded: true,
  art: 'botanico',
  quotes: true,
  paper: 'pautado',
  skipCover: false,
  spreadView: 'semana',
}

export const DEFAULT_META: Meta = {
  reviewedUntil: null,
  notifiedReview: null,
  notifiedSunday: null,
  plannedWeek: null,
  dismissedPlan: null,
  dismissedGoals: null,
  notifiedGoals: null,
}

const emptyData = (): AgendaData => ({
  tasks: {},
  routines: {},
  entries: {},
  weekNotes: {},
  goals: {},
  settings: { ...DEFAULT_SETTINGS },
  meta: { ...DEFAULT_META },
})

export const entryKey = (routineId: string, date: DateKey) => `${routineId}|${date}`

const dropEntries = (entries: Record<string, RoutineEntry>, routineId: string) =>
  Object.fromEntries(Object.entries(entries).filter(([k]) => !k.startsWith(`${routineId}|`)))

// A cor da capa fica guardada fora dos dados do usuário para a capa já aparecer certa antes do login.
const COVER_KEY = 'agenda:capa'
/** Classes do papel: tom e bordas douradas. */
export const paperClasses = (s: Pick<Settings, 'paperTone' | 'gilded'>) => `tom--${s.paperTone ?? 'marfim'}${s.gilded ?? true ? ' douradas' : ''}`

export function lastCoverColor(): CoverColor {
  const v = localStorage.getItem(COVER_KEY)
  return (COVER_COLORS as readonly string[]).includes(v ?? '') ? (v as CoverColor) : DEFAULT_SETTINGS.cover
}
export const rememberCover = (c: CoverColor) => localStorage.setItem(COVER_KEY, c)

export const useAgenda = create<AgendaState>()(
  persist(
    (set, get) => ({
      ...emptyData(),

      addTask: (date, title, time = null, endTime = null) => {
        const id = uuid()
        const now = Date.now()
        const task: Task = { id, date, title, time, endTime: time ? endTime : null, note: '', done: false, carriedFrom: null, createdAt: now, updatedAt: now }
        set((s) => ({ tasks: { ...s.tasks, [id]: task } }))
        return id
      },

      updateTask: (id, patch) =>
        set((s) => {
          const t = s.tasks[id]
          if (!t) return s
          return { tasks: { ...s.tasks, [id]: { ...t, ...patch, updatedAt: Date.now() } } }
        }),

      toggleTask: (id) =>
        set((s) => {
          const t = s.tasks[id]
          if (!t) return s
          return { tasks: { ...s.tasks, [id]: { ...t, done: !t.done, updatedAt: Date.now() } } }
        }),

      deleteTask: (id) => set((s) => (s.tasks[id] ? { tasks: omit(s.tasks, id) } : s)),

      restoreTask: (task) => set((s) => ({ tasks: { ...s.tasks, [task.id]: task } })),

      carryTask: (id, to) =>
        set((s) => {
          const t = s.tasks[id]
          if (!t || t.date === to) return s
          const moved: Task = { ...t, date: to, done: false, missed: false, carriedFrom: t.carriedFrom ?? t.date, updatedAt: Date.now() }
          return { tasks: { ...s.tasks, [id]: moved } }
        }),

      addRoutine: ({ title, time, endTime = null, weekdays }) => {
        const id = uuid()
        const now = Date.now()
        const routine: Routine = { id, title, time, endTime: time ? endTime : null, weekdays, startDate: todayKey(), endDate: null, createdAt: now, updatedAt: now }
        set((s) => ({ routines: { ...s.routines, [id]: routine } }))
        return id
      },

      updateRoutine: (id, patch) =>
        set((s) => {
          const r = s.routines[id]
          if (!r) return s
          return { routines: { ...s.routines, [id]: { ...r, ...patch, updatedAt: Date.now() } } }
        }),

      endRoutine: (id) =>
        set((s) => {
          const r = s.routines[id]
          if (!r) return s
          const yesterday = shiftDay(todayKey(), -1)
          // criada hoje (ou para o futuro): não tem passado para guardar
          if (r.startDate > yesterday) return { routines: omit(s.routines, id), entries: dropEntries(s.entries, id) }
          return { routines: { ...s.routines, [id]: { ...r, endDate: yesterday, updatedAt: Date.now() } } }
        }),

      deleteRoutine: (id) =>
        set((s) => (s.routines[id] ? { routines: omit(s.routines, id), entries: dropEntries(s.entries, id) } : s)),

      setEntry: (routineId, date, patch) =>
        set((s) => {
          const key = entryKey(routineId, date)
          const prev = s.entries[key] ?? { done: false, note: '', skipped: false, updatedAt: 0 }
          return { entries: { ...s.entries, [key]: { ...prev, ...patch, updatedAt: Date.now() } } }
        }),

      taskToRoutine: (taskId) => {
        const t = get().tasks[taskId]
        if (!t) return null
        const today = todayKey()
        const start = t.date > today ? t.date : today
        const id = uuid()
        const now = Date.now()
        const routine: Routine = {
          id,
          title: t.title,
          time: t.time,
          endTime: t.endTime ?? null,
          weekdays: [0, 1, 2, 3, 4, 5, 6],
          startDate: start,
          endDate: null,
          createdAt: now,
          updatedAt: now,
        }
        set((s) => ({
          routines: { ...s.routines, [id]: routine },
          // tarefas passadas ficam no histórico; de hoje em diante viram a rotina
          tasks: t.date >= today ? omit(s.tasks, taskId) : s.tasks,
          entries:
            t.date === start && (t.done || t.note)
              ? { ...s.entries, [entryKey(id, start)]: { done: t.done, note: t.note, skipped: false, updatedAt: now } }
              : s.entries,
        }))
        return id
      },

      setWeekNote: (week, text) => set((s) => ({ weekNotes: { ...s.weekNotes, [week]: text } })),

      addGoal: (year, title, target) => {
        const id = uuid()
        const now = Date.now()
        const goal: Goal = { id, year, title: title.trim(), target, progress: 0, done: false, note: '', createdAt: now, updatedAt: now }
        set((s) => ({ goals: { ...s.goals, [id]: goal } }))
        return id
      },

      updateGoal: (id, patch) =>
        set((s) => {
          const g = s.goals[id]
          if (!g) return s
          const next = { ...g, ...patch, updatedAt: Date.now() }
          if (next.target !== null) {
            next.target = Math.max(1, Math.round(next.target))
            next.progress = Math.max(0, Math.round(next.progress))
            // chegou no total: deixa de ser "não cumprida"
            if (next.progress >= next.target && next.progress > g.progress) next.missed = false
          }
          if (patch.done) next.missed = false
          if (patch.missed) next.done = false
          return { goals: { ...s.goals, [id]: next } }
        }),

      deleteGoal: (id) => set((s) => ({ goals: omit(s.goals, id) })),

      updateSettings: (patch) => {
        if (patch.cover) rememberCover(patch.cover)
        set((s) => ({ settings: { ...s.settings, ...patch } }))
      },

      updateMeta: (patch) => set((s) => ({ meta: { ...s.meta, ...patch } })),

      replaceAll: (data) =>
        set({
          ...emptyData(),
          ...data,
          settings: { ...DEFAULT_SETTINGS, ...data.settings },
          meta: { ...DEFAULT_META, ...data.meta },
        }),
    }),
    {
      name: 'agenda:sem-dono',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s): AgendaData => ({
        tasks: s.tasks,
        routines: s.routines,
        entries: s.entries,
        weekNotes: s.weekNotes,
        goals: s.goals,
        settings: s.settings,
        meta: s.meta,
      }),
      // nunca herda dados de quem estava logado antes: o que não veio do storage volta ao vazio
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AgendaData>
        return {
          ...current,
          ...emptyData(),
          ...p,
          settings: { ...DEFAULT_SETTINGS, ...p.settings },
          meta: { ...DEFAULT_META, ...p.meta },
        }
      },
    },
  ),
)

/** Carrega a agenda de quem entrou (cada conta tem a sua, guardada neste aparelho). */
export async function openUserAgenda(userId: string) {
  useAgenda.persist.setOptions({ name: `agenda:${userId}` })
  await useAgenda.persist.rehydrate()
  rememberCover(useAgenda.getState().settings.cover)
}
