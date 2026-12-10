import { useCallback, useEffect, useRef, useState } from 'react'
import { LoginForm, NewPasswordForm } from './LoginForm'
import { IdPage } from './IdPage'
import { REDUCED_MOTION, SPREAD_QUERY, useMediaQuery } from '../../lib/hooks'
import { cls } from '../../lib/utils'
import { coverClasses, type CoverColor, type CoverMark } from '../../store/types'
import { Flourish, PageArt } from '../art/Art'
import { QUOTES } from '../../lib/quotes'

interface CoverProps {
  color: CoverColor
  /** etiqueta colada ou nome gravado em dourado */
  mark: CoverMark
  /** classes do papel (tom e bordas douradas) */
  paperClass?: string
  /** null: ninguém entrou ainda (a etiqueta vira o login) */
  name: string | null
  /** dados carregados: já dá para abrir */
  ready: boolean
  recovery: boolean
  autoOpen: boolean
  onOpened: () => void
}

const OPEN_MS = { wide: 1150, narrow: 820 }

/** A capa do caderno, com elástico e etiqueta. Tocar abre (a capa gira e o livro se abre). */
export function Cover({ color, mark, paperClass, name, ready, recovery, autoOpen, onOpened }: CoverProps) {
  const wide = useMediaQuery(SPREAD_QUERY)
  const reduced = useMediaQuery(REDUCED_MOTION)
  const [opening, setOpening] = useState(false)
  // cadastro: a capa se abre e mostra a folha de dados pessoais
  const [signup, setSignup] = useState(false)
  const showId = signup && !name
  const timer = useRef(0)
  const canOpen = !!name && ready && !recovery

  const open = useCallback(() => {
    if (!canOpen || opening) return
    if (reduced) {
      onOpened()
      return
    }
    setOpening(true)
    timer.current = window.setTimeout(onOpened, wide ? OPEN_MS.wide : OPEN_MS.narrow)
  }, [canOpen, opening, reduced, wide, onOpened])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (!autoOpen || !canOpen) return
    const t = window.setTimeout(open, 450)
    return () => window.clearTimeout(t)
  }, [autoOpen, canOpen, open])

  useEffect(() => {
    if (!canOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canOpen, open])

  const year = new Date().getFullYear()
  const engraved = !!name && !recovery && mark === 'gravado'

  return (
    <div className={cls('cover-desk', coverClasses(color), paperClass, wide ? 'cover-desk--wide' : 'cover-desk--narrow')}>
      <div className={cls('cover-book', (opening || showId) && 'is-opening', showId && 'is-signup')}>
        <div className="cover-book__pages" aria-hidden={!showId}>
          {showId ? (
            <IdPage onBack={() => setSignup(false)} />
          ) : (
          <div className="firstpage">
            <PageArt seed={year} className="firstpage__art" />
            <p className="firstpage__small">esta agenda pertence a</p>
            <p className="firstpage__name">{name}</p>
            <p className="firstpage__year">{year}</p>
            <figure className="quote firstpage__quote">
              <Flourish />
              <blockquote>{QUOTES[year % QUOTES.length]}</blockquote>
            </figure>
          </div>
          )}
        </div>

        <div
          className={cls('cover', canOpen && 'cover--openable')}
          onClick={canOpen ? open : undefined}
          role={canOpen ? 'button' : undefined}
          inert={showId || undefined}
          tabIndex={canOpen ? 0 : undefined}
          aria-label={canOpen ? 'Abrir a agenda' : undefined}
        >
          <div className="cover__front">
            <span className="skin" aria-hidden />
            <div className="cover__spine" />
            <span className="cover__frame" aria-hidden />
            <span className="cover__corner cover__corner--t" aria-hidden />
            <span className="cover__corner cover__corner--b" aria-hidden />
            <div className="cover__title" aria-hidden>
              <span className="cover__kicker foil">agenda</span>
              <span className="cover__year foil">{year}</span>
              <Flourish className="cover__orn" />
            </div>
            {!engraved && (
            <div className="cover__label" onClick={canOpen ? undefined : (e) => e.stopPropagation()}>
              {recovery ? (
                <NewPasswordForm />
              ) : name ? (
                <div className="owner">
                  <p className="label-form__eyebrow">Esta agenda pertence a</p>
                  <p className="owner__name">{name}</p>
                </div>
              ) : (
                <LoginForm onSignup={() => setSignup(true)} />
              )}
            </div>
            )}
            {engraved && (
              <p className="cover__engraved">
                <span className="foil">{name}</span>
              </p>
            )}
            {name && !recovery && <p className="cover__hint">{ready ? 'toque para abrir' : 'abrindo…'}</p>}
            <div className="cover__band" />
          </div>
          <div className="cover__back" />
        </div>
      </div>
    </div>
  )
}
