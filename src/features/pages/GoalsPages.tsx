import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, Minus, Plus, Target, Trash2, Undo2, X } from 'lucide-react'
import { useToday } from '../../lib/clock'
import { fromKey } from '../../lib/dates'
import { cls, plural } from '../../lib/utils'
import { useAgenda } from '../../store/agenda'
import type { Goal } from '../../store/types'
import { CheckBox } from '../ui/CheckBox'
import { PageArt } from '../art/Art'
import { goalDone, goalShare, goalStatus, goalsOfYear, useGoalsYear, yearOf, type GoalStatus } from '../../store/goals'
import { toast } from '../../store/ui'

/** Ano aberto: o escolhido nas setinhas, ou o de hoje (vira sozinho no ano novo). */
function useOpenYear() {
  const today = useToday()
  const chosen = useGoalsYear((s) => s.year)
  return chosen ?? yearOf(today)
}

/** Toque na caixinha: em aberto → cumprida → não cumprida → em aberto */
const NEXT: Record<GoalStatus, GoalStatus> = { pending: 'done', done: 'missed', missed: 'pending' }

/** Quanto do ano já passou (0–1). */
function yearElapsed(year: number, today: string): number {
  const t = fromKey(today)
  if (t.getFullYear() < year) return 0
  if (t.getFullYear() > year) return 1
  const start = new Date(year, 0, 1).getTime()
  const end = new Date(year + 1, 0, 1).getTime()
  return (t.getTime() - start) / (end - start)
}

export function GoalsListPage() {
  const today = useToday()
  const year = useOpenYear()
  const setYear = useGoalsYear((s) => s.setYear)
  const thisYear = yearOf(today)
  const all = useAgenda((s) => s.goals)
  const goals = goalsOfYear(all, year)
  const reached = goals.filter(goalDone).length
  const missed = goals.filter((g) => g.missed).length
  const open = goals.length - reached - missed
  const overall = goals.length ? goals.reduce((n, g) => n + goalShare(g), 0) / goals.length : 0
  const elapsed = yearElapsed(year, today)

  return (
    <div className="sheetpage goals">
      <header className="sheetpage__head">
        <PageArt seed={year} className="goals__art" />
        <h2 className="sheetpage__title goals__title">
          <Target size={22} aria-hidden /> Metas
          <span className="goals__year">
            <button type="button" className="miniweek__arrow" onClick={() => setYear(year - 1 === thisYear ? null : year - 1)} aria-label="Ano anterior">
              <ChevronLeft size={16} />
            </button>
            {year}
            <button type="button" className="miniweek__arrow" onClick={() => setYear(year + 1 === thisYear ? null : year + 1)} aria-label="Próximo ano">
              <ChevronRight size={16} />
            </button>
          </span>
        </h2>
        {goals.length > 0 && (
          <p className="sheetpage__lead">
            {reached} de {goals.length} {plural(goals.length, 'cumprida', 'cumpridas')}
            {missed > 0 && ` · ${missed} não ${plural(missed, 'cumprida', 'cumpridas')}`}
          </p>
        )}
        {year < thisYear && open > 0 && (
          <p className="goals__closing">
            {year} acabou: {plural(open, 'falta dizer se a meta foi cumprida', `faltam ${open} metas: cumpridas ou não?`)}
          </p>
        )}
      </header>

      {goals.length > 0 && (
        <div className="goals__overview">
          <Meter label="das metas" value={overall} />
          <Meter label="do ano" value={elapsed} muted />
        </div>
      )}

      {goals.length === 0 ? (
        <p className="empty">Nenhuma meta para {year} ainda. Ideias: ler 12 livros, tirar a CNH, guardar R$ 5.000, correr 100 km.</p>
      ) : (
        <ul className="glist">
          {goals.map((g) => (
            <GoalRow key={g.id} goal={g} />
          ))}
        </ul>
      )}
    </div>
  )
}

/** Barrinha de progresso com o número ao lado. */
function Meter({ label, value, muted }: { label: string; value: number; muted?: boolean }) {
  const p = Math.round(value * 100)
  return (
    <div className={cls('gmeter', muted && 'gmeter--muted')} role="img" aria-label={`${p}% ${label}`}>
      <span className="gmeter__num">{p}%</span>
      <span className="gmeter__label">{label}</span>
      <span className="gmeter__track">
        <span style={{ width: `${p}%` }} />
      </span>
    </div>
  )
}

function GoalRow({ goal: g }: { goal: Goal }) {
  const updateGoal = useAgenda((s) => s.updateGoal)
  const deleteGoal = useAgenda((s) => s.deleteGoal)
  const addGoal = useAgenda((s) => s.addGoal)
  const [open, setOpen] = useState(false)
  const done = goalDone(g)
  const status = goalStatus(g)
  const setStatus = (to: GoalStatus) => {
    if (g.target === null) updateGoal(g.id, { done: to === 'done', missed: to === 'missed' })
    else updateGoal(g.id, { missed: to === 'missed' })
    if (to === 'done') toast(`Meta cumprida: “${g.title}” 🎉`)
  }

  const bump = (n: number) => {
    const before = goalDone(g)
    updateGoal(g.id, { progress: g.progress + n })
    if (!before && g.target !== null && g.progress + n >= g.target) {
      navigator.vibrate?.(30)
      toast(`Meta cumprida: “${g.title}” 🎉`)
    }
  }

  const remove = () => {
    deleteGoal(g.id)
    toast(`“${g.title}” saiu das metas`, {
      label: 'Desfazer',
      run: () => {
        const id = addGoal(g.year, g.title, g.target)
        updateGoal(id, { progress: g.progress, done: g.done, missed: !!g.missed, note: g.note })
      },
    })
  }

  return (
    <li className={cls('glist__row', done && 'is-done', status === 'missed' && 'is-missed')}>
      <div className="glist__main">
        {g.target === null ? (
          <CheckBox
            state={status}
            label={
              status === 'pending' ? `Marcar “${g.title}” como cumprida` : status === 'done' ? `Marcar “${g.title}” como não cumprida` : `Voltar “${g.title}” para em aberto`
            }
            onToggle={() => setStatus(NEXT[status])}
          />
        ) : (
          <span className={cls('glist__star', status === 'missed' && 'glist__star--miss')} aria-label={status === 'missed' ? 'não cumprida' : done ? 'cumprida' : 'em aberto'}>
            {status === 'missed' ? '✗' : done ? '★' : '☆'}
          </span>
        )}
        <button type="button" className="glist__body" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span className="glist__title">
            <span className="strike">{g.title}</span>
          </span>
          {g.note.trim() && !open && <span className="glist__note">{g.note.trim()}</span>}
        </button>
        {g.target !== null && (
          <span className="glist__count">
            <button type="button" className="glist__step" onClick={() => bump(-1)} disabled={g.progress <= 0} aria-label={`Tirar 1 de “${g.title}”`}>
              <Minus size={14} />
            </button>
            <span className="glist__num">
              {g.progress}
              <small>/{g.target}</small>
            </span>
            <button type="button" className="glist__step" onClick={() => bump(1)} aria-label={`Somar 1 em “${g.title}”`}>
              <Plus size={14} />
            </button>
          </span>
        )}
      </div>

      {g.target !== null && (
        <span className="gmeter__track glist__track" aria-hidden>
          <span style={{ width: `${Math.min(100, (g.progress / g.target) * 100)}%` }} />
        </span>
      )}

      {open && (
        <div className="glist__edit">
          <label className="field">
            <span className="field__label">Meta</span>
            <input className="field__input field__input--hand" value={g.title} maxLength={200} onChange={(e) => updateGoal(g.id, { title: e.target.value })} />
          </label>
          {g.target !== null && (
            <div className="glist__nums">
              <label className="field">
                <span className="field__label">Já foi</span>
                <input className="field__input" type="number" inputMode="numeric" min={0} value={g.progress} onChange={(e) => updateGoal(g.id, { progress: Number(e.target.value) || 0 })} />
              </label>
              <label className="field">
                <span className="field__label">De</span>
                <input className="field__input" type="number" inputMode="numeric" min={1} value={g.target} onChange={(e) => updateGoal(g.id, { target: Number(e.target.value) || 1 })} />
              </label>
            </div>
          )}
          <label className="field">
            <span className="field__label">Observação</span>
            <textarea
              className="field__input field__input--hand glist__notein"
              rows={2}
              value={g.note}
              maxLength={2000}
              placeholder="Por que essa meta, como vou chegar lá…"
              onChange={(e) => updateGoal(g.id, { note: e.target.value })}
            />
          </label>
          <div className="glist__actions">
            {status === 'pending' ? (
              <>
                {g.target === null && (
                  <button type="button" className="btn btn--ok btn--sm" onClick={() => setStatus('done')}>
                    <Check size={14} aria-hidden /> Cumpri
                  </button>
                )}
                <button type="button" className="btn btn--miss btn--sm" onClick={() => setStatus('missed')}>
                  <X size={14} aria-hidden /> Não cumpri
                </button>
              </>
            ) : (
              (g.target === null || status === 'missed') && (
                <button type="button" className="btn btn--sm" onClick={() => setStatus('pending')}>
                  <Undo2 size={14} aria-hidden /> Voltar para em aberto
                </button>
              )
            )}
            <button type="button" className="btn btn--sm" onClick={() => setOpen(false)}>
              Pronto
            </button>
            <button type="button" className="btn btn--ghost btn--sm btn--danger" onClick={remove}>
              <Trash2 size={14} aria-hidden /> Apagar
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

export function GoalsNewPage() {
  const year = useOpenYear()
  const addGoal = useAgenda((s) => s.addGoal)
  const [title, setTitle] = useState('')
  const [counted, setCounted] = useState(false)
  const [target, setTarget] = useState('12')
  const n = Math.round(Number(target))
  const valid = title.trim().length > 0 && (!counted || n >= 1)

  return (
    <div className="sheetpage">
      <header className="sheetpage__head">
        <h2 className="sheetpage__title sheetpage__title--sm">Nova meta para {year}</h2>
      </header>
      <form
        className="rform"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          addGoal(year, title, counted ? n : null)
          toast(`“${title.trim()}” entrou nas metas de ${year}`)
          setTitle('')
        }}
      >
        <label className="field">
          <span className="field__label">O que quero alcançar</span>
          <input
            className="field__input field__input--hand"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={counted ? 'ex.: ler livros' : 'ex.: tirar a CNH'}
            maxLength={200}
          />
        </label>

        <fieldset className="field">
          <legend className="field__label">Como medir</legend>
          <div className="chips">
            <button type="button" className={cls('chip', !counted && 'is-on')} aria-pressed={!counted} onClick={() => setCounted(false)}>
              Fiz ou não fiz
            </button>
            <button type="button" className={cls('chip', counted && 'is-on')} aria-pressed={counted} onClick={() => setCounted(true)}>
              Com número
            </button>
          </div>
          {counted && (
            <label className="goals__target">
              <span>quantas vezes / unidades:</span>
              <input className="field__input" type="number" inputMode="numeric" min={1} value={target} onChange={(e) => setTarget(e.target.value)} />
            </label>
          )}
        </fieldset>

        <button type="submit" className="btn btn--ink" disabled={!valid}>
          Anotar meta
        </button>
      </form>
      <aside className="tip">
        <p>
          <b>Dica:</b> metas com número ganham + e − para ir marcando ao longo do ano (um livro lido, um km corrido). Toque numa meta para editar ou
          escrever uma observação.
        </p>
      </aside>
    </div>
  )
}
