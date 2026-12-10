import { useRef, useState } from 'react'
import { Plus } from 'lucide-react'
import { parseTimeFromText } from '../../lib/time'
import { cls } from '../../lib/utils'
import { dateLong, type DateKey } from '../../lib/dates'
import { useAgenda } from '../../store/agenda'

interface Props {
  date: DateKey
  compact?: boolean
  className?: string
  /** chamado depois de anotar (a semana usa para rolar até a tarefa nova) */
  onAdded?: () => void
}

/** A próxima linha em branco do dia: é só escrever. Enter anota e já deixa pronta a seguinte. */
export function AddLine({ date, compact, className, onAdded }: Props) {
  const [text, setText] = useState('')
  const cancelled = useRef(false)
  const addTask = useAgenda((s) => s.addTask)

  const commit = () => {
    const raw = text.trim()
    if (!raw) return
    const { title, time, endTime } = parseTimeFromText(raw)
    addTask(date, title, time, endTime)
    setText('')
    onAdded?.()
  }

  return (
    <form
      className={cls('item addline', compact && 'item--compact', className)}
      onSubmit={(e) => {
        e.preventDefault()
        commit()
      }}
    >
      <span className="item__time" />
      <span className="addline__plus" aria-hidden>
        <Plus size={compact ? 15 : 17} />
      </span>
      <input
        className="addline__input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (cancelled.current) {
            cancelled.current = false
            return
          }
          commit()
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            cancelled.current = true
            setText('')
            e.currentTarget.blur()
          }
        }}
        placeholder={compact ? 'anotar…' : 'anotar… (ex.: 14h dentista)'}
        aria-label={`Anotar tarefa em ${dateLong(date)}`}
        enterKeyHint="enter"
        autoComplete="off"
        autoCapitalize="sentences"
        maxLength={300}
      />
    </form>
  )
}
