import { memo } from 'react'
import { PenLine } from 'lucide-react'
import { PaperTextarea } from '../ui/TextAreas'
import { useToday } from '../../lib/clock'
import { cls } from '../../lib/utils'
import { dayOfMonth, daysOfWeek, weekdayOf, WEEKDAY, weekNumber, weekRange, type DateKey } from '../../lib/dates'
import { useAgenda } from '../../store/agenda'
import { dayStats, isPending, useDayItems } from '../../store/items'
import { useNav } from '../../store/nav'
import { openPlanner } from '../../store/ui'
import { RunningHead } from './PageHead'
import { Quote } from '../art/Quote'
import { quoteOfWeek } from '../../lib/quotes'

/** Página de abertura da semana no celular: foco da semana e um resumo de cada dia. */
export const WeekOverviewPage = memo(function WeekOverviewPage({ week }: { week: DateKey }) {
  const note = useAgenda((s) => s.weekNotes[week] ?? '')
  const setWeekNote = useAgenda((s) => s.setWeekNote)

  return (
    <div className="ov">
      <RunningHead week={week} />
      <header className="ov__head">
        <h2 className="ov__title">Semana {weekNumber(week)}</h2>
        <p className="ov__range">{weekRange(week)}</p>
      </header>
      <Quote text={quoteOfWeek(week)} className="ov__quote" />

      <section className="ov__notes">
        <h3 className="ov__label">Foco da semana</h3>
        <PaperTextarea
          value={note}
          onChange={(v) => setWeekNote(week, v)}
          autoGrow
          rows={3}
          placeholder="Metas, prioridades, lembretes…"
          aria-label="Foco da semana"
        />
      </section>

      <ol className="ov__days">
        {daysOfWeek(week).map((d) => (
          <OverviewDay key={d} date={d} />
        ))}
      </ol>

      <button type="button" className="ov__plan pencil" onClick={openPlanner}>
        <PenLine size={16} aria-hidden /> Planejar a semana
      </button>
    </div>
  )
})

function OverviewDay({ date }: { date: DateKey }) {
  const today = useToday()
  const go = useNav((s) => s.go)
  const items = useDayItems(date)
  const { total, done } = dayStats(items)
  const preview = items.filter(isPending).slice(0, 2).map((i) => i.title)

  return (
    <li>
      <button type="button" className={cls('ov__day', date === today && 'is-today')} onClick={() => go({ t: 'day', date })}>
        <span className="ov__wd">
          <span className="marker">{WEEKDAY[weekdayOf(date)]}</span> <b>{dayOfMonth(date)}</b>
        </span>
        <span className="ov__preview">{preview.length ? preview.join(' · ') : total ? 'tudo marcado' : '—'}</span>
        {total > 0 && <span className={cls('ov__count', done === total && 'is-all')}>{done}/{total}</span>}
      </button>
    </li>
  )
}
