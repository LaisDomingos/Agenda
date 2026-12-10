import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode, type TransitionEvent } from 'react'
import { isTypingTarget } from '../../lib/utils'
import { comparePages, pageId, type Dir, type Mode, type PageKey } from '../../store/nav'

/*
 * Motor de virar páginas.
 *
 * Livro aberto (spread): duas páginas lado a lado; a folha da direita gira em torno da lombada
 * mostrando no verso a página esquerda da próxima dupla (e o contrário para voltar).
 * Página única (single): a folha gira em torno da encadernação, à esquerda.
 *
 * A folha é animada direto no DOM (sem re-render a cada quadro): segue o dedo/mouse ao arrastar
 * e termina com transição CSS. Quando a página pedida muda por botão, a virada é automática.
 */

interface Flip {
  from: PageKey
  to: PageKey
  dir: Dir
  drag: boolean
}

interface Drag {
  id: number
  x0: number
  y0: number
  started: boolean
  dir: Dir
  width: number
  lastX: number
  lastT: number
  vx: number
}

export interface FlipBookProps {
  mode: Mode
  page: PageKey
  neighbor: (k: PageKey, dir: Dir) => PageKey | null
  /** a pessoa terminou de virar uma página arrastando */
  onFlip: (k: PageKey) => void
  renderSpread: (k: PageKey) => { left: ReactNode; right: ReactNode }
  renderSingle: (k: PageKey) => ReactNode
  reducedMotion: boolean
}

const EASE = 'cubic-bezier(.36,.07,.2,1)'
const DURATION: Record<Mode, number> = { spread: 760, single: 540 }
/** na página única a folha só precisa passar do ângulo reto para sumir pela encadernação */
const SINGLE_MAX = 118

function Surface({ side, children, shade }: { side: 'left' | 'right' | 'single'; children?: ReactNode; shade?: 'under' | 'land' }) {
  return (
    <div className={`page page--${side}`}>
      <div className="page__inner">{children}</div>
      {shade && <div className={`page__shade page__shade--${shade}`} data-shade={shade} />}
    </div>
  )
}

export function FlipBook({ mode, page, neighbor, onFlip, renderSpread, renderSingle, reducedMotion }: FlipBookProps) {
  const [shown, setShown] = useState<PageKey>(page)
  const [flip, setFlip] = useState<Flip | null>(null)

  const stageRef = useRef<HTMLDivElement>(null)
  const leafRef = useRef<HTMLDivElement>(null)
  const flipRef = useRef<Flip | null>(null)
  const progress = useRef(0)
  const target = useRef<0 | 1>(1)
  const fallback = useRef(0)
  const pendingCommit = useRef<string | null>(null)
  const drag = useRef<Drag | null>(null)
  const suppressClick = useRef(false)

  const startFlip = (f: Flip) => {
    flipRef.current = f
    progress.current = 0
    setFlip(f)
  }

  /** Posiciona a folha e as sombras para o progresso p (0 = começo, 1 = virada). */
  const apply = (p: number, ms: number) => {
    const f = flipRef.current
    const leaf = leafRef.current
    const stage = stageRef.current
    progress.current = p
    if (!f || !leaf || !stage) return
    // L: quanto a folha já saiu da posição deitada
    const L = mode === 'single' && f.dir === -1 ? 1 - p : p
    const angle = mode === 'spread' ? (f.dir === 1 ? -180 : 180) * L : -SINGLE_MAX * L
    const timing = ms ? `${ms}ms ${EASE}` : ''
    leaf.style.transition = ms ? `transform ${timing}` : 'none'
    leaf.style.transform = `rotateY(${angle}deg)`
    stage.querySelectorAll<HTMLElement>('[data-shade]').forEach((el) => {
      const kind = el.dataset.shade
      const o = kind === 'front' ? L * 0.5 : kind === 'back' ? (1 - L) * 0.38 : kind === 'under' ? (1 - L) * 0.6 : L * 0.22
      el.style.transition = ms ? `opacity ${timing}` : 'none'
      el.style.opacity = o.toFixed(3)
    })
  }

  const finish = () => {
    const f = flipRef.current
    if (!f) return
    window.clearTimeout(fallback.current)
    flipRef.current = null
    if (target.current === 1) {
      if (f.drag) {
        pendingCommit.current = pageId(f.to)
        onFlip(f.to)
      }
      setShown(f.to)
    }
    setFlip(null)
  }

  const animateTo = (to: 0 | 1, ms: number) => {
    target.current = to
    if (reducedMotion || ms <= 0) {
      finish()
      return
    }
    apply(to, ms)
    window.clearTimeout(fallback.current)
    // se o transitionend não vier (aba em segundo plano, valor igual…), termina mesmo assim
    fallback.current = window.setTimeout(finish, ms + 180)
  }

  // Página pedida por botão/teclado/aba: vira sozinha.
  useEffect(() => {
    if (flip) return
    const wanted = pageId(page)
    if (pendingCommit.current) {
      if (pendingCommit.current !== wanted) return
      pendingCommit.current = null
    }
    if (wanted === pageId(shown)) return
    if (reducedMotion) {
      setShown(page)
      return
    }
    startFlip({ from: shown, to: page, dir: comparePages(page, shown) >= 0 ? 1 : -1, drag: false })
  }, [page, shown, flip, reducedMotion])

  // Folha montada: põe na posição inicial e, se não for arrasto, anima até o fim.
  useLayoutEffect(() => {
    if (!flip) return
    apply(flip.drag ? progress.current : 0, 0)
    if (flip.drag) return
    let r2 = 0
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => animateTo(1, DURATION[mode]))
    })
    return () => {
      cancelAnimationFrame(r1)
      cancelAnimationFrame(r2)
    }
  }, [flip])

  useEffect(() => () => window.clearTimeout(fallback.current), [])

  // ---- arrastar para virar ----
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (flipRef.current || (e.pointerType === 'mouse' && e.button !== 0) || isTypingTarget(e.target)) return
    const rect = e.currentTarget.getBoundingClientRect()
    drag.current = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      started: false,
      dir: 1,
      width: rect.width * (mode === 'spread' ? 0.8 : 0.72),
      lastX: e.clientX,
      lastT: e.timeStamp,
      vx: 0,
    }
  }

  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x0
    const dy = e.clientY - d.y0
    if (!d.started) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return
      // movimento vertical: é rolagem, não virada
      if (Math.abs(dx) < Math.abs(dy) * 1.25) {
        drag.current = null
        return
      }
      const dir: Dir = dx < 0 ? 1 : -1
      const to = neighbor(shown, dir)
      if (!to) {
        drag.current = null
        return
      }
      d.started = true
      d.dir = dir
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        /* ok */
      }
      startFlip({ from: shown, to, dir, drag: true })
    }
    const dt = Math.max(1, e.timeStamp - d.lastT)
    d.vx = 0.7 * ((e.clientX - d.lastX) / dt) + 0.3 * d.vx
    d.lastX = e.clientX
    d.lastT = e.timeStamp
    const p = Math.min(1, Math.max(0, (d.dir === 1 ? -dx : dx) / d.width))
    apply(p, 0)
  }

  const endDrag = (e: RPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.started) return
    suppressClick.current = true
    window.setTimeout(() => (suppressClick.current = false), 350)
    const p = progress.current
    const flick = d.dir === 1 ? -d.vx : d.vx
    const complete = !cancelled && (p > 0.38 || (flick > 0.4 && p > 0.04))
    const base = DURATION[mode]
    animateTo(complete ? 1 : 0, Math.max(170, Math.round(base * (complete ? 1 - p : p))))
  }

  // ---- desenho ----
  const flipping = !!flip
  let content: ReactNode

  if (mode === 'spread') {
    if (!flip) {
      const s = renderSpread(shown)
      content = (
        <>
          <Surface side="left">{s.left}</Surface>
          <Surface side="right">{s.right}</Surface>
        </>
      )
    } else {
      const from = renderSpread(flip.from)
      const to = renderSpread(flip.to)
      const fwd = flip.dir === 1
      content = (
        <>
          <Surface side="left" shade={fwd ? 'land' : 'under'}>
            {fwd ? from.left : to.left}
          </Surface>
          <Surface side="right" shade={fwd ? 'under' : 'land'}>
            {fwd ? to.right : from.right}
          </Surface>
          <div ref={leafRef} className={`leaf leaf--${fwd ? 'right' : 'left'}`} onTransitionEnd={onLeafEnd}>
            <div className="leaf__face leaf__face--front">
              <Surface side={fwd ? 'right' : 'left'}>{fwd ? from.right : from.left}</Surface>
              <div className="leaf__shade" data-shade="front" />
            </div>
            <div className="leaf__face leaf__face--back">
              <Surface side={fwd ? 'left' : 'right'}>{fwd ? to.left : to.right}</Surface>
              <div className="leaf__shade" data-shade="back" />
            </div>
          </div>
        </>
      )
    }
  } else if (!flip) {
    content = <Surface side="single">{renderSingle(shown)}</Surface>
  } else {
    const fwd = flip.dir === 1
    content = (
      <>
        <Surface side="single" shade="under">
          {renderSingle(fwd ? flip.to : flip.from)}
        </Surface>
        <div ref={leafRef} className="leaf leaf--single" onTransitionEnd={onLeafEnd}>
          <div className="leaf__face leaf__face--front">
            <Surface side="single">{renderSingle(fwd ? flip.from : flip.to)}</Surface>
            <div className="leaf__shade" data-shade="front" />
          </div>
          <div className="leaf__face leaf__face--back">
            <div className="page page--single page--verso" />
            <div className="leaf__shade" data-shade="back" />
          </div>
        </div>
      </>
    )
  }

  function onLeafEnd(e: TransitionEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget && e.propertyName === 'transform') finish()
  }

  return (
    <div
      ref={stageRef}
      className={`stage stage--${mode}${flipping ? ' is-flipping' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endDrag(e, false)}
      onPointerCancel={(e) => endDrag(e, true)}
      onClickCapture={(e) => {
        if (suppressClick.current) {
          e.preventDefault()
          e.stopPropagation()
          suppressClick.current = false
        }
      }}
    >
      <div className="stage__pages" inert={flipping}>
        {content}
      </div>
    </div>
  )
}
