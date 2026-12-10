import { useMemo, useState } from 'react'
import { ArrowRight, Repeat, Trash2 } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { PaperTextarea } from '../ui/TextAreas'
import { useToday } from '../../lib/clock'
import { formatRange } from '../../lib/time'
import { plural } from '../../lib/utils'
import { dayOfMonth, daysOfWeek, relativeDay, shiftDay, weekdayOf, WEEKDAY, weekOf, weekRange, type DateKey } from '../../lib/dates'
import { useAgenda } from '../../store/agenda'
import { deleteTaskWithUndo } from '../../store/items'
import { goWeek, useNav } from '../../store/nav'
import { closePlanner, toast, useUi } from '../../store/ui'

/** No domingo planeja a semana que vem; nos outros dias, a semana atual. */
export function planTarget(today: DateKey): DateKey {
  return weekdayOf(today) === 0 ? shiftDay(today, 1) : weekOf(today)
}

export function SundayPlanner() {
  const open = useUi((s) => s.planner)
  return (
    <Sheet open={open} onClose={closePlanner} label="Planejar a semana" className="sheet__panel--wide">
      {open && <PlannerBody />}
    </Sheet>
  )
}

function PlannerBody() {
  const today = useToday()
  const target = planTarget(today)
  const source = shiftDay(target, -7)
  const days = daysOfWeek(target)
  const tasks = useAgenda((s) => s.tasks)
  const routines = useAgenda((s) => s.routines)
  const note = useAgenda((s) => s.weekNotes[target] ?? '')
  const setWeekNote = useAgenda((s) => s.setWeekNote)
  const carryTask = useAgenda((s) => s.carryTask)
  const updateMeta = useAgenda((s) => s.updateMeta)
  const [dest, setDest] = useState<Record<string, DateKey>>({})

  const leftovers = useMemo(
    () =>
      Object.values(tasks)
        .filter((t) => !t.done && !t.missed && t.date >= source && t.date < target)
        .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '99').localeCompare(b.time ?? '99')),
    [tasks, source, target],
  )
  const activeRoutines = useMemo(
    () => Object.values(routines).filter((r) => !r.endDate || r.endDate >= target),
    [routines, target],
  )

  // planejando no meio da semana, sugere hoje (e não uma segunda que já passou)
  const firstDay = days.includes(today) ? today : days[0]
  const destOf = (id: string) => dest[id] ?? firstDay
  const carry = (id: string) => carryTask(id, destOf(id))
  const carryAll = () => {
    leftovers.forEach((t) => carry(t.id))
    toast(`${leftovers.length} ${plural(leftovers.length, 'tarefa levada', 'tarefas levadas')} para a semana`)
  }

  const openWeek = () => {
    updateMeta({ plannedWeek: target })
    closePlanner()
    goWeek(target)
  }

  return (
    <div className="planner">
      <header className="sheet__head">
        <p className="sheet__eyebrow">{weekdayOf(today) === 0 ? 'Domingo de planejar' : 'Planejar a semana'}</p>
        <h2 className="sheet__title">{weekRange(target)}</h2>
      </header>

      <section className="planner__step">
        <h3>
          <span className="planner__n">1</span> O que ficou pendente
        </h3>
        {leftovers.length === 0 ? (
          <p className="hint">Nada pendente da semana anterior. Página limpa!</p>
        ) : (
          <>
            <ul className="planner__list">
              {leftovers.map((t) => (
                <li key={t.id} className="planner__row">
                  <span className="planner__task">
                    {t.time && <b>{formatRange(t.time, t.endTime)} </b>}
                    {t.title}
                    <small> · era {relativeDay(t.date, today)}</small>
                  </span>
                  <span className="planner__actions">
                    <select
                      className="field__input planner__select"
                      value={destOf(t.id)}
                      onChange={(e) => setDest((d) => ({ ...d, [t.id]: e.target.value }))}
                      aria-label={`Levar “${t.title}” para`}
                    >
                      {days.filter((d) => d >= firstDay).map((d) => (
                        <option key={d} value={d}>
                          {WEEKDAY[weekdayOf(d)]} {dayOfMonth(d)}
                        </option>
                      ))}
                    </select>
                    <button type="button" className="btn btn--sm" onClick={() => carry(t.id)} aria-label={`Levar “${t.title}”`}>
                      <ArrowRight size={15} aria-hidden /> Levar
                    </button>
                    <button
                      type="button"
                      className="btn btn--sm btn--ghost btn--danger"
                      onClick={() => deleteTaskWithUndo(t.id)}
                      aria-label={`Descartar “${t.title}”`}
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            {leftovers.length > 1 && (
              <button type="button" className="btn btn--sm" onClick={carryAll}>
                Levar tudo
              </button>
            )}
          </>
        )}
      </section>

      <section className="planner__step">
        <h3>
          <span className="planner__n">2</span> Foco da semana
        </h3>
        <PaperTextarea value={note} onChange={(v) => setWeekNote(target, v)} autoGrow rows={3} placeholder="O que importa nesta semana?" aria-label="Foco da semana" />
      </section>

      <section className="planner__step">
        <h3>
          <span className="planner__n">3</span> Rotina
        </h3>
        {activeRoutines.length === 0 ? (
          <p className="hint">Nenhuma tarefa fixa ainda.</p>
        ) : (
          <p className="planner__routines">
            <Repeat size={14} aria-hidden /> Entram sozinhas:{' '}
            {activeRoutines.map((r) => (r.time ? `${r.title} (${formatRange(r.time, r.endTime)})` : r.title)).join(' · ')}
          </p>
        )}
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => {
            closePlanner()
            useNav.getState().go({ t: 'routine' })
          }}
        >
          Ajustar rotina
        </button>
      </section>

      <section className="planner__step">
        <h3>
          <span className="planner__n">4</span> Anote os dias
        </h3>
        <p className="hint">Abra a semana e escreva em cada dia: compromissos com horário, tarefas soltas, o que quiser.</p>
      </section>

      <footer className="sheet__foot">
        <button type="button" className="btn btn--ink" onClick={openWeek}>
          Abrir a semana <ArrowRight size={16} aria-hidden />
        </button>
      </footer>
    </div>
  )
}
