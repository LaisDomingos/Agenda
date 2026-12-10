import { memo } from 'react'
import { CornerDownRight, Repeat } from 'lucide-react'
import { CheckBox, checkLabel } from '../ui/CheckBox'
import { formatRange, formatTime, spokenRange } from '../../lib/time'
import { cls } from '../../lib/utils'
import { relativeDay } from '../../lib/dates'
import { statusOf, toggleItem, type DayItem } from '../../store/items'
import { openEditor } from '../../store/ui'
import { useToday } from '../../lib/clock'

interface Props {
  item: DayItem
  /** versão pequena, para os quadros da semana no livro aberto */
  compact?: boolean
}

export const TaskItem = memo(function TaskItem({ item, compact }: Props) {
  const today = useToday()
  // na margem vai o início; o fim aparece a lápis depois do título ("até 15h")
  const time = item.time ? formatTime(item.time) : null
  const until = item.time && item.endTime ? formatTime(item.endTime) : null
  const status = item.done ? 'feita' : item.missed ? 'não feita' : item.skipped ? 'pulada' : 'a fazer'

  return (
    <div
      className={cls(
        'item',
        compact && 'item--compact',
        item.done && 'is-done',
        item.missed && 'is-missed',
        item.skipped && 'is-skipped',
        item.kind === 'routine' && 'item--routine',
      )}
    >
      <span className="item__time" aria-hidden={!time}>
        {time}
      </span>
      <CheckBox
        state={statusOf(item)}
        skipped={item.skipped}
        round={item.kind === 'routine'}
        label={checkLabel(statusOf(item), item.title)}
        onToggle={() => toggleItem(item)}
      />
      <button
        type="button"
        className="item__body"
        onClick={() => openEditor({ kind: item.kind, id: item.id, date: item.date })}
        aria-label={`${item.title}${item.time ? `, ${spokenRange(item.time, item.endTime)}` : ''}, ${status}. Abrir detalhes`}
      >
        <span className="item__line">
          {item.time && <span className="item__tinline">{formatRange(item.time, item.endTime)}</span>}
          <span className="item__title">
            <span className="strike">{item.title}</span>
          </span>
          {until && <span className="item__until">até {until}</span>}
          {item.kind === 'routine' && <Repeat className="item__icon" size={13} aria-hidden />}
          {item.carriedFrom && (
            <span className="item__carried" title={`Veio de ${relativeDay(item.carriedFrom, today)}`}>
              <CornerDownRight size={13} aria-hidden />
            </span>
          )}
          {item.skipped && <span className="item__tag">pulada</span>}
        </span>
        {item.note && <span className="item__note">{item.note}</span>}
      </button>
    </div>
  )
})
