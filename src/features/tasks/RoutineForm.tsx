import { useState } from 'react'
import { WEEK_ORDER, WEEKDAY_FULL, WEEKDAY_LETTER } from '../../lib/dates'
import { cls } from '../../lib/utils'
import { TimeRange } from '../ui/TimeRange'

export interface RoutineDraft {
  title: string
  time: string | null
  endTime: string | null
  weekdays: number[]
}

interface Props {
  initial?: RoutineDraft
  submitLabel: string
  onSubmit: (draft: RoutineDraft) => void
  autoFocus?: boolean
}

const ALL = [0, 1, 2, 3, 4, 5, 6]
const PRESETS: { label: string; days: number[] }[] = [
  { label: 'Todo dia', days: ALL },
  { label: 'Dias úteis', days: [1, 2, 3, 4, 5] },
  { label: 'Fim de semana', days: [0, 6] },
]
const same = (a: number[], b: number[]) => a.length === b.length && a.every((d) => b.includes(d))

export function RoutineForm({ initial, submitLabel, onSubmit, autoFocus }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [time, setTime] = useState<string | null>(initial?.time ?? null)
  const [endTime, setEndTime] = useState<string | null>(initial?.endTime ?? null)
  const [days, setDays] = useState<number[]>(initial?.weekdays ?? ALL)
  const valid = title.trim().length > 0 && days.length > 0

  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]))

  return (
    <form
      className="rform"
      onSubmit={(e) => {
        e.preventDefault()
        if (!valid) return
        onSubmit({ title: title.trim(), time, endTime: time ? endTime : null, weekdays: [...days].sort() })
        if (!initial) {
          setTitle('')
          setTime(null)
          setEndTime(null)
          setDays(ALL)
        }
      }}
    >
      <label className="field">
        <span className="field__label">O que entra todo dia</span>
        <input
          className="field__input field__input--hand"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="ex.: beber 2 litros de água"
          autoFocus={autoFocus}
          maxLength={200}
        />
      </label>

      <div className="field">
        <span className="field__label">Horário (opcional)</span>
        <TimeRange
          start={time}
          end={endTime}
          onChange={(s, e) => {
            setTime(s)
            setEndTime(e)
          }}
        />
      </div>

      <fieldset className="field">
        <legend className="field__label">Em quais dias</legend>
        <div className="days">
          {WEEK_ORDER.map((d) => (
            <button
              key={d}
              type="button"
              className={cls('days__day', days.includes(d) && 'is-on')}
              aria-pressed={days.includes(d)}
              aria-label={WEEKDAY_FULL[d]}
              onClick={() => toggleDay(d)}
            >
              {WEEKDAY_LETTER[d]}
            </button>
          ))}
        </div>
        <div className="chips">
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className={cls('chip', same(days, p.days) && 'is-on')} onClick={() => setDays(p.days)}>
              {p.label}
            </button>
          ))}
        </div>
      </fieldset>

      <button type="submit" className="btn btn--ink" disabled={!valid}>
        {submitLabel}
      </button>
    </form>
  )
}
