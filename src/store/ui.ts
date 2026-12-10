import { create } from 'zustand'
import type { DateKey } from '../lib/dates'

export interface EditTarget {
  kind: 'task' | 'routine'
  id: string
  date: DateKey
}

export interface ToastMsg {
  id: number
  text: string
  action?: { label: string; run: () => void }
}

interface UiState {
  editing: EditTarget | null
  routineEditing: string | null
  review: DateKey | null
  planner: boolean
  toast: ToastMsg | null
}

export const useUi = create<UiState>(() => ({
  editing: null,
  routineEditing: null,
  review: null,
  planner: false,
  toast: null,
}))

export const openEditor = (target: EditTarget) => useUi.setState({ editing: target })
export const closeEditor = () => useUi.setState({ editing: null })
export const openRoutineEditor = (id: string) => useUi.setState({ routineEditing: id })
export const closeRoutineEditor = () => useUi.setState({ routineEditing: null })
export const openReview = (date: DateKey) => useUi.setState({ review: date })
export const closeReview = () => useUi.setState({ review: null })
export const openPlanner = () => useUi.setState({ planner: true })
export const closePlanner = () => useUi.setState({ planner: false })

let seq = 0
export const toast = (text: string, action?: ToastMsg['action']) => useUi.setState({ toast: { id: ++seq, text, action } })
export const dismissToast = () => useUi.setState({ toast: null })

export function anySheetOpen(): boolean {
  const s = useUi.getState()
  return !!(s.editing || s.routineEditing || s.review || s.planner)
}
