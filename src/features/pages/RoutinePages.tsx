import { useMemo } from 'react'
import { Repeat } from 'lucide-react'
import { CheckBox, checkLabel } from '../ui/CheckBox'
import { cls } from '../../lib/utils'
import { RoutineForm } from '../tasks/RoutineForm'
import { useToday } from '../../lib/clock'
import { formatRange } from '../../lib/time'
import { weekdaysLabel } from '../../lib/dates'
import { entryKey, useAgenda } from '../../store/agenda'
import { routineItem, routineOn, statusOf, toggleItem } from '../../store/items'
import { openRoutineEditor, toast } from '../../store/ui'

export function RoutineListPage() {
  const today = useToday()
  const routines = useAgenda((s) => s.routines)
  const entries = useAgenda((s) => s.entries)

  const active = useMemo(
    () =>
      Object.values(routines)
        .filter((r) => !r.endDate || r.endDate >= today)
        .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99') || a.createdAt - b.createdAt),
    [routines, today],
  )

  return (
    <div className="sheetpage">
      <header className="sheetpage__head">
        <h2 className="sheetpage__title">
          <Repeat size={22} aria-hidden /> Rotina
        </h2>
        <p className="sheetpage__lead">Tarefas que entram sozinhas nos dias escolhidos. Em cada dia você risca (ou pula) a sua.</p>
      </header>

      {active.length === 0 ? (
        <p className="empty">Nenhuma rotina ainda. Ideias: beber água, remédio às 8h, academia seg/qua/sex, ler 10 páginas.</p>
      ) : (
        <ul className="rlist lined">
          {active.map((r) => {
            const on = routineOn(r, today)
            const e = entries[entryKey(r.id, today)]
            const item = routineItem(r, today, e)
            const state = statusOf(item)
            return (
              <li key={r.id} className="rlist__row">
                {on ? (
                  <CheckBox
                    round
                    state={state}
                    skipped={item.skipped}
                    label={`${checkLabel(state, r.title)} hoje`}
                    onToggle={() => toggleItem(item)}
                  />
                ) : (
                  <span className="rlist__off" title="Não entra hoje">
                    ·
                  </span>
                )}
                <button type="button" className="rlist__body" onClick={() => openRoutineEditor(r.id)}>
                  <span className={cls('rlist__title', on && state === 'done' && 'is-done', on && state === 'missed' && 'is-missed')}>
                    {r.time && <b>{formatRange(r.time, r.endTime)} </b>}
                    <span className="strike">{r.title}</span>
                  </span>
                  <span className="rlist__days">{weekdaysLabel(r.weekdays)}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function RoutineNewPage() {
  const addRoutine = useAgenda((s) => s.addRoutine)
  return (
    <div className="sheetpage">
      <header className="sheetpage__head">
        <h2 className="sheetpage__title sheetpage__title--sm">Nova rotina</h2>
      </header>
      <RoutineForm
        submitLabel="Colocar na rotina"
        onSubmit={(draft) => {
          addRoutine(draft)
          toast(`“${draft.title}” entra ${weekdaysLabel(draft.weekdays)} a partir de hoje`)
        }}
      />
      <aside className="tip">
        <p>
          <b>Dica:</b> qualquer tarefa da agenda pode virar rotina. Abra a tarefa e toque em “Repetir todo dia”.
        </p>
      </aside>
    </div>
  )
}
