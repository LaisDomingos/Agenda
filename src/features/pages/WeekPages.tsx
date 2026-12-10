import { memo, useRef } from 'react'
import { ListChecks, PenLine } from 'lucide-react'
import { openPlanner, openReview } from '../../store/ui'
import { TaskItem } from '../tasks/TaskItem'
import { AddLine } from '../tasks/AddLine'
import { PaperTextarea } from '../ui/TextAreas'
import { useToday } from '../../lib/clock'
import { cls } from '../../lib/utils'
import { dateLong, dayOfMonth, daysOfWeek, weekdayOf, WEEKDAY, WEEKDAY_FULL, weekNumber, weekRange, type DateKey } from '../../lib/dates'
import { useAgenda } from '../../store/agenda'
import { dayStats, itemKey, useDayItems } from '../../store/items'
import { PageArt } from '../art/Art'
import { Quote } from '../art/Quote'
import { quoteOfWeek, seedOf } from '../../lib/quotes'

/** Página da esquerda do livro aberto: foco da semana + segunda, terça e quarta. */
export const WeekLeftPage = memo(function WeekLeftPage({ week }: { week: DateKey }) {
  const days = daysOfWeek(week)
  return (
    <div className="wk">
      <WeekNotesBox week={week} />
      {days.slice(0, 3).map((d) => (
        <DayBox key={d} date={d} />
      ))}
    </div>
  )
})

/** Página da direita: quinta a domingo. */
export const WeekRightPage = memo(function WeekRightPage({ week }: { week: DateKey }) {
  const days = daysOfWeek(week)
  return (
    <div className="wk">
      {days.slice(3).map((d) => (
        <DayBox key={d} date={d} />
      ))}
    </div>
  )
})

function WeekNotesBox({ week }: { week: DateKey }) {
  const note = useAgenda((s) => s.weekNotes[week] ?? '')
  const setWeekNote = useAgenda((s) => s.setWeekNote)
  return (
    <section className="wk__box wk__notes" aria-label="Foco da semana">
      <header className="wk__head">
        <h2 className="wk__title">Semana {weekNumber(week)}</h2>
        <span className="wk__range">{weekRange(week)}</span>
        <button type="button" className="plan-link" onClick={openPlanner}>
          <PenLine size={13} aria-hidden /> planejar
        </button>
      </header>
      <Quote text={quoteOfWeek(week)} className="wk__quote" plain />
      <PageArt seed={seedOf(week) / 7} className="wk__art" />
      <PaperTextarea
        className="wk__notes-text"
        value={note}
        onChange={(v) => setWeekNote(week, v)}
        placeholder="Foco da semana, metas, lembretes…"
        aria-label="Foco da semana"
      />
    </section>
  )
}

function DayBox({ date }: { date: DateKey }) {
  const today = useToday()
  const items = useDayItems(date)
  const listRef = useRef<HTMLDivElement>(null)
  // dia cheio: a lista rola e a tarefa recém-anotada (sem horário) entra no fim
  const scrollToEnd = () => requestAnimationFrame(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight }))
  const { total, done, pending } = dayStats(items)
  const wd = weekdayOf(date)

  return (
    <section
      className={cls('wk__box daybox', date === today && 'is-today', date < today && 'is-past')}
      aria-label={`${WEEKDAY_FULL[wd]}, ${dateLong(date)}`}
    >
      <header className="daybox__head">
        <h3 className="daybox__name">
          <span className="marker">{WEEKDAY[wd]}</span>
        </h3>
        <span className="daybox__num">{dayOfMonth(date)}</span>
        {date === today && <span className="stamp">hoje</span>}
        {total > 0 &&
          (date <= today && pending > 0 ? (
            // dia que já chegou com coisa pendente: o contador abre a revisão
            <button type="button" className="daybox__count daybox__count--btn" onClick={() => openReview(date)} title="Revisar o dia">
              <ListChecks size={12} aria-hidden /> {done}/{total}
            </button>
          ) : (
            <span className={cls('daybox__count', done === total && 'is-all')}>
              {done}/{total}
            </span>
          ))}
      </header>
      <div className="daybox__body">
        {items.length > 0 && (
          <div className="daybox__list lined" ref={listRef}>
            {items.map((i) => (
              <TaskItem key={itemKey(i)} item={i} compact />
            ))}
          </div>
        )}
        <AddLine date={date} compact className="lined" onAdded={scrollToEnd} />
        <div className="daybox__rest lined" aria-hidden />
      </div>
    </section>
  )
}
