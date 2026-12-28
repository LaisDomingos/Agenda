import { useState } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import { Sheet } from '../ui/Sheet'
import { useLatched } from '../../lib/hooks'
import { useToday } from '../../lib/clock'
import { formatRange } from '../../lib/time'
import { plural } from '../../lib/utils'
import { cap, dateLong, relativeDay, shiftDay, weekdayOf, WEEKDAY_FULL, type DateKey } from '../../lib/dates'
import { useAgenda } from '../../store/agenda'
import { dayStats, isPending, itemKey, setItemDone, setItemStatus, skipWithUndo, useDayItems, type DayItem } from '../../store/items'
import { closeReview, toast, useUi } from '../../store/ui'

export function DayReview() {
  const date = useUi((s) => s.review)
  const shown = useLatched(date)
  return (
    <Sheet open={!!date} onClose={closeReview} label="Revisão do dia">
      {shown && <ReviewBody key={shown} date={shown} />}
    </Sheet>
  )
}

/** Fecha a revisão de um dia (e dos anteriores). */
export function markReviewed(date: DateKey) {
  const { meta, updateMeta } = useAgenda.getState()
  if (!meta.reviewedUntil || meta.reviewedUntil < date) updateMeta({ reviewedUntil: date })
}

function ReviewBody({ date }: { date: DateKey }) {
  const today = useToday()
  const items = useDayItems(date)
  const carryTask = useAgenda((s) => s.carryTask)
  const [kept, setKept] = useState<Set<string>>(() => new Set())
  const pending = items.filter((i) => isPending(i) && !kept.has(itemKey(i)))
  const { done, missed } = dayStats(items)
  const next = shiftDay(date, 1)
  const nextLabel = relativeDay(next, today)

  const carry = (i: DayItem) => {
    carryTask(i.id, next)
    toast(`“${i.title}” foi para ${nextLabel}`)
  }
  const keep = (i: DayItem) => setKept((s) => new Set(s).add(itemKey(i)))

  const lead =
    pending.length > 0
      ? `${plural(pending.length, 'Ficou 1 coisa', `Ficaram ${pending.length} coisas`)}. Feito ou não feito?`
      : items.length
        ? 'Tudo resolvido por aqui. Pode fechar o dia!'
        : 'Nada anotado neste dia.'

  return (
    <div className="review">
      <header className="sheet__head">
        <p className="sheet__eyebrow">Revisão do dia{date === today ? '' : ` · ${relativeDay(date, today)}`}</p>
        <h2 className="sheet__title">
          {WEEKDAY_FULL[weekdayOf(date)]}, {dateLong(date)}
        </h2>
      </header>

      <p className="review__lead">{lead}</p>

      {pending.length > 0 && (
        <ul className="review__list">
          {pending.map((i) => (
            <li key={itemKey(i)} className="review__item">
              <div className="review__text">
                <span className="review__title">
                  {i.time && <b>{formatRange(i.time, i.endTime)} </b>}
                  {i.title}
                </span>
                {i.note && <span className="review__note">{i.note}</span>}
              </div>
              <div className="review__btns">
                <button type="button" className="btn btn--ok btn--sm" onClick={() => setItemDone(i, true)}>
                  <Check size={15} aria-hidden /> Feito
                </button>
                <button type="button" className="btn btn--miss btn--sm" onClick={() => setItemStatus(i, 'missed')}>
                  <X size={15} aria-hidden /> Não feito
                </button>
                {i.kind === 'task' ? (
                  <button type="button" className="btn btn--sm" onClick={() => carry(i)}>
                    <ArrowRight size={15} aria-hidden /> {cap(nextLabel)}
                  </button>
                ) : (
                  <button type="button" className="btn btn--sm" onClick={() => skipWithUndo(i)}>
                    Pular
                  </button>
                )}
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => keep(i)}>
                  Deixar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {(done > 0 || missed > 0) && (
        <p className="review__done">
          {done > 0 && (
            <span className="review__ok">
              <Check size={15} aria-hidden /> {done} {plural(done, 'feita', 'feitas')}
            </span>
          )}
          {missed > 0 && (
            <span className="review__miss">
              <X size={15} aria-hidden /> {missed} {plural(missed, 'não feita', 'não feitas')}
            </span>
          )}
        </p>
      )}

      <footer className="sheet__foot">
        {pending.length > 1 && (
          <button type="button" className="btn" onClick={() => pending.forEach((i) => setItemDone(i, true))}>
            Tudo feito
          </button>
        )}
        <button
          type="button"
          className="btn btn--ink"
          onClick={() => {
            markReviewed(date)
            closeReview()
          }}
        >
          Fechar o dia
        </button>
      </footer>
    </div>
  )
}
