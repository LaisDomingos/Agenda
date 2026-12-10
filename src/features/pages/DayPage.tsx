import { memo } from 'react'
import { ListChecks, PenLine } from 'lucide-react'
import { TaskItem } from '../tasks/TaskItem'
import { AddLine } from '../tasks/AddLine'
import { useToday } from '../../lib/clock'
import { cls, plural } from '../../lib/utils'
import { dateLong, shiftDay, weekdayOf, weekOf, WEEKDAY_FULL, type DateKey } from '../../lib/dates'
import { MiniWeek, RunningHead } from './PageHead'
import { dayStats, itemKey, useDayItems } from '../../store/items'
import { openPlanner, openReview } from '../../store/ui'
import { PageArt } from '../art/Art'
import { Quote } from '../art/Quote'
import { quoteOfDay, seedOf } from '../../lib/quotes'

interface Props {
  date: DateKey
  /** metade da página (sábado e domingo dividem a mesma folha) */
  half?: boolean
  /** celular: a semana impressa no alto da página, para pular entre os dias */
  miniWeek?: boolean
}

/** Uma página por dia (celular, tablet em pé e o livro aberto no modo "um dia por folha"). */
export const DayPage = memo(function DayPage({ date, half, miniWeek }: Props) {
  const today = useToday()
  const items = useDayItems(date)
  const { total, done, missed, pending } = dayStats(items)
  const isToday = date === today

  return (
    <div className={cls('dayp', half && 'dayp--half', isToday && 'is-today', date < today && 'is-past')}>
      {!half && <RunningHead week={weekOf(date)} />}
      {miniWeek && <MiniWeek week={weekOf(date)} active={date} />}
      <div className="dayp__sheet">
      <header className="dayp__head">
        <PageArt seed={seedOf(date)} className="dayp__art" />
        <h2 className="dayp__weekday">
          <span className="marker">{WEEKDAY_FULL[weekdayOf(date)]}</span>
        </h2>
        <p className="dayp__date">
          {dateLong(date)}
          {isToday && <span className="stamp">hoje</span>}
        </p>
        <p className="dayp__meta">
          {total === 0
            ? 'Página em branco'
            : done === total
              ? `Tudo feito (${total})`
              : `${done} de ${total} ${plural(total, 'feita', 'feitas')}${missed ? ` · ${missed} ${plural(missed, 'não feita', 'não feitas')}` : ''}`}
          {weekdayOf(date) === 1 && (
            <button type="button" className="plan-link" onClick={openPlanner}>
              <PenLine size={13} aria-hidden /> planejar a semana
            </button>
          )}
        </p>
      </header>

      <div className="dayp__list lined with-margin">
        {items.map((i) => (
          <TaskItem key={itemKey(i)} item={i} />
        ))}
        <AddLine date={date} />
      </div>

      {date <= today && pending > 0 && (
        <button type="button" className="dayp__review" onClick={() => openReview(date)}>
          <ListChecks size={16} aria-hidden /> revisar o dia · {pending} {plural(pending, 'pendente', 'pendentes')}
        </button>
      )}

      {!half && (
        <footer className="dayp__foot">
          <PageArt seed={seedOf(date)} className="dayp__footart" />
          <Quote text={quoteOfDay(date)} className="dayp__quote" />
        </footer>
      )}
      </div>
    </div>
  )
})

/** Sábado e domingo dividindo a mesma folha. */
export function WeekendPage({ saturday }: { saturday: DateKey }) {
  return (
    <div className="wkend">
      <RunningHead week={weekOf(saturday)} />
      <DayPage date={saturday} half />
      <DayPage date={shiftDay(saturday, 1)} half />
    </div>
  )
}
