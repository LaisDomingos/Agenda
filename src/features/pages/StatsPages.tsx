import { useState } from 'react'
import { BarChart3, Check, ChevronLeft, ChevronRight, Flame, Repeat, X } from 'lucide-react'
import { useToday } from '../../lib/clock'
import { cls, plural } from '../../lib/utils'
import { dayOfMonth, dateLong, weekdayOf, WEEKDAY_LETTER, WEEKDAY_SHORT, type DateKey } from '../../lib/dates'
import { periodLabel, rateOf, usePeriodStats, useStatsPeriod, useStreak, type DayCount, type StatsKind } from '../../store/stats'

const KINDS: { id: StatsKind; label: string }[] = [
  { id: 'semana', label: 'Semana' },
  { id: 'mes', label: 'Mês' },
]

const pct = (x: number) => `${Math.round(x * 100)}%`

/** Balanço: números do período e as barras por dia. */
export function StatsMainPage() {
  const today = useToday()
  const { kind, setKind, shift, reset } = useStatsPeriod()
  const anchor = useStatsPeriod((s) => s.anchor) ?? today
  const stats = usePeriodStats(kind, anchor, today)
  const streak = useStreak(today)
  const counted = stats.done + stats.missed + stats.pending

  return (
    <div className="sheetpage stats">
      <header className="sheetpage__head">
        <h2 className="sheetpage__title">
          <BarChart3 size={22} aria-hidden /> Balanço
        </h2>
      </header>

      <div className="stats__filters">
        <div className="chips stats__kinds" role="group" aria-label="Período">
          {KINDS.map((k) => (
            <button key={k.id} type="button" className={cls('chip', kind === k.id && 'is-on')} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>
              {k.label}
            </button>
          ))}
        </div>
        <div className="stats__period">
          <button type="button" className="miniweek__arrow" onClick={() => shift(-1, today)} aria-label="Período anterior">
            <ChevronLeft size={16} />
          </button>
          <button type="button" className="stats__label" onClick={reset} title="Voltar para o período atual">
            {periodLabel(kind, anchor)}
          </button>
          <button type="button" className="miniweek__arrow" onClick={() => shift(1, today)} aria-label="Próximo período">
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {counted === 0 ? (
        <p className="empty">Nada anotado neste período (até hoje).</p>
      ) : (
        <>
          <div className="stats__hero">
            <div className="hero">
              <span className="hero__num">{stats.rate === null ? '—' : pct(stats.rate)}</span>
              <span className="hero__label">feito</span>
            </div>
            <dl className="tiles">
              <div className="tile tile--done">
                <dt>
                  <Check size={14} aria-hidden /> feitas
                </dt>
                <dd>{stats.done}</dd>
              </div>
              <div className="tile tile--miss">
                <dt>
                  <X size={14} aria-hidden /> não feitas
                </dt>
                <dd>{stats.missed}</dd>
              </div>
              <div className="tile">
                <dt>pendentes</dt>
                <dd>{stats.pending}</dd>
              </div>
              <div className="tile">
                <dt>
                  <Flame size={14} aria-hidden /> sequência
                </dt>
                <dd>
                  {streak} <small>{plural(streak, 'dia', 'dias')}</small>
                </dd>
              </div>
            </dl>
          </div>
          <p className="stats__note">
            {stats.perfectDays} de {stats.activeDays} {plural(stats.activeDays, 'dia', 'dias')} com tudo feito
            {stats.skipped > 0 && ` · ${stats.skipped} ${plural(stats.skipped, 'pulada', 'puladas')} (rotina) não entram na conta`}
          </p>
        </>
      )}

      <DayBars days={stats.days} kind={kind} today={today} />
    </div>
  )
}

/** Barras empilhadas por dia: feitas (embaixo), não feitas, pendentes (em cima). */
function DayBars({ days, kind, today }: { days: DayCount[]; kind: StatsKind; today: DateKey }) {
  const [hover, setHover] = useState<number | null>(null)
  const max = Math.max(1, ...days.map((d) => d.done + d.missed + d.pending))
  const h = hover === null ? null : days[hover]

  return (
    <figure className="bars">
      <figcaption className="bars__title">Tarefas por dia</figcaption>
      <ul className="legend" aria-label="Legenda">
        <li>
          <span className="legend__swatch legend__swatch--done" /> <Check size={12} aria-hidden /> feitas
        </li>
        <li>
          <span className="legend__swatch legend__swatch--miss" /> <X size={12} aria-hidden /> não feitas
        </li>
        <li>
          <span className="legend__swatch legend__swatch--rest" /> pendentes / planejadas
        </li>
      </ul>

      <div className={cls('bars__plot', `bars__plot--${kind}`)} onPointerLeave={() => setHover(null)}>
        <div className="bars__grid" aria-hidden>
          <span data-v={max} />
          <span data-v={Math.round(max / 2)} />
          <span data-v={0} />
        </div>
        {days.map((d, i) => {
          const total = d.done + d.missed + d.pending
          const label = `${dateLong(d.date)}: ${d.done} ${plural(d.done, 'feita', 'feitas')}, ${d.missed} não ${plural(d.missed, 'feita', 'feitas')}, ${d.pending} ${d.future ? 'planejadas' : 'pendentes'}`
          return (
            <div
              key={d.date}
              className={cls('bars__col', d.date === today && 'is-today', d.future && 'is-future', hover === i && 'is-hover')}
              onPointerEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              role="img"
              aria-label={label}
            >
              <div className="bars__stack" style={{ height: `${(total / max) * 100}%` }}>
                {d.done > 0 && <span className="bars__seg bars__seg--done" style={{ flexGrow: d.done }} />}
                {d.missed > 0 && <span className="bars__seg bars__seg--miss" style={{ flexGrow: d.missed }} />}
                {d.pending > 0 && <span className="bars__seg bars__seg--rest" style={{ flexGrow: d.pending }} />}
              </div>
              <span className="bars__x">{xLabel(d.date, kind, i)}</span>
            </div>
          )
        })}
        {h && (
          <div className="ctip" style={{ left: `${((hover! + 0.5) / days.length) * 100}%` }} role="status">
            <b>{dateLong(h.date)}</b>
            <span className="ctip__row ctip__row--done">✓ {h.done} {plural(h.done, 'feita', 'feitas')}</span>
            <span className="ctip__row ctip__row--miss">✗ {h.missed} não {plural(h.missed, 'feita', 'feitas')}</span>
            <span className="ctip__row">
              {h.pending} {h.future ? 'planejadas' : 'pendentes'}
            </span>
          </div>
        )}
      </div>
    </figure>
  )
}

function xLabel(date: DateKey, kind: StatsKind, i: number): string {
  if (kind === 'semana') return `${WEEKDAY_LETTER[weekdayOf(date)]} ${dayOfMonth(date)}`
  const n = dayOfMonth(date)
  return n === 1 || n % 5 === 0 || i === 0 ? String(n) : ''
}

/** Balanço das rotinas no período: quanto de cada uma foi cumprido. */
export function StatsRoutinesPage() {
  const today = useToday()
  const kind = useStatsPeriod((s) => s.kind)
  const anchor = useStatsPeriod((s) => s.anchor) ?? today
  const stats = usePeriodStats(kind, anchor, today)
  const byWeekday = useWeekdayRates(stats.days)

  return (
    <div className="sheetpage stats">
      <header className="sheetpage__head">
        <h2 className="sheetpage__title">
          <Repeat size={20} aria-hidden /> Rotinas
        </h2>
        <p className="sheetpage__lead">{periodLabel(kind, anchor)} · até hoje</p>
      </header>

      {stats.routines.length === 0 ? (
        <p className="empty">Nenhuma rotina entrou neste período.</p>
      ) : (
        <ul className="hbars">
          {stats.routines.map((r) => {
            const n = r.done + r.missed + r.pending
            return (
              <li key={r.id} className="hbars__row">
                <span className="hbars__name">{r.title}</span>
                <span className="hbars__val">
                  {n ? (
                    <>
                      {r.done}/{n} <small>{pct(rateOf(r))}</small>
                    </>
                  ) : (
                    <small>{r.skipped} {plural(r.skipped, 'pulada', 'puladas')}</small>
                  )}
                </span>
                <span
                  className="hbars__track"
                  role="img"
                  aria-label={`${r.title}: ${r.done} feitas, ${r.missed} não feitas, ${r.pending} pendentes${r.skipped ? `, ${r.skipped} puladas` : ''}`}
                >
                  {r.done > 0 && <span className="bars__seg bars__seg--done" style={{ flexGrow: r.done }} />}
                  {r.missed > 0 && <span className="bars__seg bars__seg--miss" style={{ flexGrow: r.missed }} />}
                  {r.pending > 0 && <span className="bars__seg bars__seg--rest" style={{ flexGrow: r.pending }} />}
                </span>
              </li>
            )
          })}
        </ul>
      )}

      {byWeekday.some((w) => w.total > 0) && (
        <section className="wdrates">
          <h3 className="field__label">Dia da semana · % feito</h3>
          <ul className="wdrates__list">
            {byWeekday.map((w) => (
              <li key={w.wd} className="wdrates__item" title={w.total ? `${w.done} de ${w.total}` : 'nada anotado'}>
                <span className="wdrates__bar">
                  <span style={{ height: w.total ? `${(w.done / w.total) * 100}%` : 0 }} />
                </span>
                <span className="wdrates__pct">{w.total ? pct(w.done / w.total) : '—'}</span>
                <span className="wdrates__wd">{WEEKDAY_SHORT[w.wd]}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

/** % feito por dia da semana (seg…dom), somando os dias do período até hoje. */
function useWeekdayRates(days: DayCount[]) {
  const order = [1, 2, 3, 4, 5, 6, 0]
  return order.map((wd) => {
    const ds = days.filter((d) => !d.future && weekdayOf(d.date) === wd)
    const done = ds.reduce((n, d) => n + d.done, 0)
    const total = ds.reduce((n, d) => n + d.done + d.missed + d.pending, 0)
    return { wd, done, total }
  })
}
