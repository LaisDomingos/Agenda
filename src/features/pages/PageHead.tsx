import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useToday } from '../../lib/clock'
import { cls } from '../../lib/utils'
import { dayOfMonth, daysOfWeek, shiftDay, weekdayOf, WEEKDAY_FULL, WEEKDAY_LETTER, weekMonthLabel, weekNumber, weekRange, type DateKey } from '../../lib/dates'
import { dayStats, useDayItems } from '../../store/items'
import { useNav } from '../../store/nav'

/** Cabeçalho impresso no alto da página, como numa agenda de papel. */
export function RunningHead({ week }: { week: DateKey }) {
  return (
    <div className="runhead">
      <span className="runhead__month">{weekMonthLabel(week)}</span>
      <span className="runhead__week" title={weekRange(week)}>
        semana {weekNumber(week)}
      </span>
    </div>
  )
}

/** A semana impressa na página (toque num dia para ir até ele). */
export function MiniWeek({ week, active }: { week: DateKey; active: DateKey | null }) {
  const today = useToday()
  const go = useNav((s) => s.go)
  // outra semana abre sempre na segunda-feira
  const jump = (n: number) => go(active ? { t: 'day', date: shiftDay(week, 7 * n) } : { t: 'overview', week: shiftDay(week, 7 * n) })

  return (
    <nav className="miniweek" aria-label="Dias da semana">
      <button type="button" className="miniweek__arrow" onClick={() => jump(-1)} aria-label="Semana anterior">
        <ChevronLeft size={15} />
      </button>
      <ol className="miniweek__days">
        {daysOfWeek(week).map((d) => (
          <MiniDay key={d} date={d} active={d === active} today={d === today} onClick={() => go({ t: 'day', date: d })} />
        ))}
      </ol>
      <button type="button" className="miniweek__arrow" onClick={() => jump(1)} aria-label="Próxima semana">
        <ChevronRight size={15} />
      </button>
    </nav>
  )
}

function MiniDay({ date, active, today, onClick }: { date: DateKey; active: boolean; today: boolean; onClick: () => void }) {
  const { total, pending } = dayStats(useDayItems(date))
  const wd = weekdayOf(date)
  return (
    <li>
      <button
        type="button"
        className={cls('miniday', active && 'is-active', today && 'is-today')}
        onClick={onClick}
        aria-current={active ? 'date' : undefined}
        aria-label={`${WEEKDAY_FULL[wd]}, ${dayOfMonth(date)}${today ? ' (hoje)' : ''}${pending ? `, ${pending} a fazer` : ''}`}
      >
        <span className="miniday__letter">{WEEKDAY_LETTER[wd]}</span>
        <span className="miniday__num">{dayOfMonth(date)}</span>
        <span className={cls('miniday__tick', total > 0 && (pending === 0 ? 'is-done' : 'is-pending'))} aria-hidden />
      </button>
    </li>
  )
}
