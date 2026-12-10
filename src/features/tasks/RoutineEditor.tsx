import { useState } from 'react'
import { Sheet } from '../ui/Sheet'
import { RoutineForm } from './RoutineForm'
import { useLatched } from '../../lib/hooks'
import { useAgenda } from '../../store/agenda'
import { closeRoutineEditor, toast, useUi } from '../../store/ui'
import { weekdaysLabel } from '../../lib/dates'

export function RoutineEditor() {
  const id = useUi((s) => s.routineEditing)
  const shown = useLatched(id)
  const routine = useAgenda((s) => (shown ? s.routines[shown] : undefined))

  return (
    <Sheet open={!!id && !!routine} onClose={closeRoutineEditor} label="Editar rotina">
      {routine && <RoutineEditorBody key={routine.id} id={routine.id} />}
    </Sheet>
  )
}

function RoutineEditorBody({ id }: { id: string }) {
  const routine = useAgenda((s) => s.routines[id])
  const updateRoutine = useAgenda((s) => s.updateRoutine)
  const endRoutine = useAgenda((s) => s.endRoutine)
  const deleteRoutine = useAgenda((s) => s.deleteRoutine)
  const [confirm, setConfirm] = useState<'end' | 'delete' | null>(null)
  if (!routine) return null

  return (
    <div className="editor">
      <header className="sheet__head">
        <p className="sheet__eyebrow">Rotina · {weekdaysLabel(routine.weekdays)}</p>
        <h2 className="sheet__title">{routine.title}</h2>
      </header>

      <RoutineForm
        initial={{ title: routine.title, time: routine.time, endTime: routine.endTime ?? null, weekdays: routine.weekdays }}
        submitLabel="Salvar rotina"
        onSubmit={(draft) => {
          updateRoutine(id, draft)
          closeRoutineEditor()
          toast('Rotina atualizada')
        }}
      />

      <div className="danger">
        {confirm === null && (
          <>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirm('end')}>
              Parar a partir de hoje
            </button>
            <button type="button" className="btn btn--ghost btn--sm btn--danger" onClick={() => setConfirm('delete')}>
              Apagar de todos os dias
            </button>
          </>
        )}
        {confirm && (
          <div className="danger__confirm">
            <p>
              {confirm === 'end'
                ? 'Ela some de hoje em diante. Os dias que já passaram continuam como estão.'
                : 'Ela some de todos os dias, inclusive do que já foi riscado.'}
            </p>
            <div className="danger__btns">
              <button type="button" className="btn btn--sm" onClick={() => setConfirm(null)}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn--sm btn--ink"
                onClick={() => {
                  if (confirm === 'end') endRoutine(id)
                  else deleteRoutine(id)
                  closeRoutineEditor()
                  toast(confirm === 'end' ? 'Rotina encerrada' : 'Rotina apagada')
                }}
              >
                {confirm === 'end' ? 'Parar' : 'Apagar'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
