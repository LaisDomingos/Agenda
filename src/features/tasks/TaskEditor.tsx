import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, CalendarDays, Check, Clock, NotebookPen, Repeat, Trash2, X } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { TimeRange } from '../ui/TimeRange'
import { PaperTextarea } from '../ui/TextAreas'
import { useLatched } from '../../lib/hooks'
import { useToday } from '../../lib/clock'
import { dateLong, relativeDay, shiftDay, weekdaysLabel, WEEKDAY_FULL, weekdayOf } from '../../lib/dates'
import { entryKey, useAgenda } from '../../store/agenda'
import {
  deleteTaskWithUndo,
  routineItem,
  setItemNote,
  setItemTime,
  setItemTitle,
  skipWithUndo,
  taskItem,
  setItemStatus,
  type DayItem,
} from '../../store/items'
import { closeEditor, openRoutineEditor, toast, useUi, type EditTarget } from '../../store/ui'

function useEditItem(target: EditTarget | null): DayItem | null {
  const task = useAgenda((s) => (target?.kind === 'task' ? s.tasks[target.id] : undefined))
  const routine = useAgenda((s) => (target?.kind === 'routine' ? s.routines[target.id] : undefined))
  const entry = useAgenda((s) => (target?.kind === 'routine' ? s.entries[entryKey(target.id, target.date)] : undefined))
  return useMemo(() => {
    if (task) return taskItem(task)
    if (routine && target) return routineItem(routine, target.date, entry)
    return null
  }, [task, routine, entry, target])
}

export function TaskEditor() {
  const target = useUi((s) => s.editing)
  const shown = useLatched(target)
  const item = useEditItem(shown)

  return (
    <Sheet open={!!target && !!item} onClose={closeEditor} label="Detalhes da tarefa">
      {shown && item && <EditorBody key={`${shown.kind}:${shown.id}`} item={item} />}
    </Sheet>
  )
}

/** Tudo é salvo na hora; o selo "Salvo" confirma quando a pessoa para de mexer. */
function useSavedBadge() {
  const [saved, setSaved] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const markChanged = () => {
    setSaved(false)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setSaved(true), 500)
  }
  return { saved, markChanged }
}

function EditorBody({ item }: { item: DayItem }) {
  const today = useToday()
  const originalTitle = useRef(item.title)
  const moveTask = useAgenda((s) => s.updateTask)
  const taskToRoutine = useAgenda((s) => s.taskToRoutine)
  const routine = useAgenda((s) => (item.kind === 'routine' ? s.routines[item.id] : undefined))
  const isTask = item.kind === 'task'
  const { saved, markChanged } = useSavedBadge()

  const changeDate = (date: string) => {
    if (!date || date === item.date) return
    moveTask(item.id, { date })
    markChanged()
    useUi.setState((s) => (s.editing ? { editing: { ...s.editing, date } } : s))
    toast(`Passada para ${relativeDay(date, today)}`)
  }

  return (
    <div className="editor">
      <div className="editor__saved" role="status">
        {saved && (
          <span>
            <Check size={14} aria-hidden /> Salvo
          </span>
        )}
      </div>
      <header className="sheet__head">
        <p className="sheet__eyebrow">
          {isTask ? (
            <>
              {WEEKDAY_FULL[weekdayOf(item.date)]}, {dateLong(item.date)}
            </>
          ) : (
            <>
              <Repeat size={13} aria-hidden /> Rotina · {routine ? weekdaysLabel(routine.weekdays) : ''} · {dateLong(item.date)}
            </>
          )}
        </p>
        <PaperTextarea
          className={`editor__title${item.done ? ' is-done' : ''}`}
          value={item.title}
          onChange={(v) => {
            setItemTitle(item, v.replace(/\n/g, ' '))
            markChanged()
          }}
          onBlur={() => {
            if (!item.title.trim()) setItemTitle(item, originalTitle.current)
          }}
          autoGrow
          lined={false}
          rows={1}
          aria-label="Tarefa"
          placeholder="O que fazer?"
          maxLength={300}
        />
        {!isTask && <p className="hint">O nome e o horário valem para todos os dias da rotina.</p>}
      </header>

      <div className="field">
        <span className="field__label">
          <Clock size={15} aria-hidden /> Horário (opcional)
        </span>
        <TimeRange
          start={item.time}
          end={item.endTime}
          onChange={(s, e) => {
            setItemTime(item, s, e)
            markChanged()
          }}
        />
      </div>

      {isTask && (
        <div className="field">
          <span className="field__label">
            <CalendarDays size={15} aria-hidden /> Dia
          </span>
          <div className="field__row">
            <input
              className="field__input field__input--date"
              type="date"
              value={item.date}
              onChange={(e) => changeDate(e.target.value)}
              aria-label="Dia da tarefa"
            />
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => changeDate(shiftDay(item.date, 1))}>
              dia seguinte <ArrowRight size={14} aria-hidden />
            </button>
          </div>
        </div>
      )}

      <div className="field">
        <span className="field__label">
          <NotebookPen size={15} aria-hidden /> Observação{!isTask && ' deste dia'}
        </span>
        <PaperTextarea
          className="editor__note"
          value={item.note}
          onChange={(v) => {
            setItemNote(item, v)
            markChanged()
          }}
          autoGrow
          rows={2}
          placeholder="Detalhes, endereço, o que levar, como foi…"
          maxLength={2000}
        />
      </div>

      <div className="editor__actions">
        {item.done || item.missed ? (
          <button type="button" className="btn btn--ink" onClick={() => setItemStatus(item, 'pending')}>
            {item.done ? 'Desmarcar feito' : 'Desmarcar não feito'}
          </button>
        ) : (
          <>
            <button type="button" className="btn btn--ok" onClick={() => setItemStatus(item, 'done')}>
              <Check size={16} aria-hidden /> Feito
            </button>
            <button type="button" className="btn btn--miss" onClick={() => setItemStatus(item, 'missed')}>
              <X size={16} aria-hidden /> Não feito
            </button>
          </>
        )}
        {!isTask && (
          <button
            type="button"
            className="btn"
            onClick={() => {
              closeEditor()
              skipWithUndo(item)
            }}
          >
            Pular este dia
          </button>
        )}
        {!isTask && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              closeEditor()
              openRoutineEditor(item.id)
            }}
          >
            Editar rotina
          </button>
        )}
        {isTask && (
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              const id = taskToRoutine(item.id)
              closeEditor()
              if (id) toast('Agora entra todos os dias', { label: 'Ajustar', run: () => openRoutineEditor(id) })
            }}
          >
            <Repeat size={15} aria-hidden /> Repetir todo dia
          </button>
        )}
        {isTask && (
          <button
            type="button"
            className="btn btn--ghost btn--danger"
            onClick={() => {
              closeEditor()
              deleteTaskWithUndo(item.id)
            }}
          >
            <Trash2 size={15} aria-hidden /> Apagar
          </button>
        )}
      </div>
    </div>
  )
}
