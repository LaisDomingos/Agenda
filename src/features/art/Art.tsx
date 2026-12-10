import { useId, type ReactNode } from 'react'
import { useAgenda } from '../../store/agenda'
import type { ArtTheme } from '../../store/types'
import { cls } from '../../lib/utils'

/*
 * Desenhos de traço fino (como os de agendas ilustradas), com uma mancha de aquarela atrás.
 * Tudo em SVG, na cor do tema (--art-ink / --art-wash), para ficar bom em qualquer papel.
 */

type P = [number, number]
const r1 = (n: number) => Math.round(n * 10) / 10

/** Folha em forma de amêndoa, com nervura, saindo de (x, y) no ângulo dado. */
function Leaf({ x, y, angle, len, w }: { x: number; y: number; angle: number; len: number; w: number }) {
  const d = `M0 0C${r1(len * 0.3)} ${-w} ${r1(len * 0.75)} ${-w} ${len} 0C${r1(len * 0.75)} ${w} ${r1(len * 0.3)} ${w} 0 0Z`
  return (
    <g transform={`translate(${r1(x)} ${r1(y)}) rotate(${r1(angle)})`}>
      <path d={d} />
      <path className="art__thin" d={`M${r1(len * 0.12)} 0L${r1(len * 0.82)} 0`} />
    </g>
  )
}

/** Ponto e direção (em graus) numa curva de Bézier cúbica. */
function onCurve(p0: P, p1: P, p2: P, p3: P, t: number): { x: number; y: number; deg: number } {
  const u = 1 - t
  const x = u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0]
  const y = u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0])
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])
  return { x, y, deg: (Math.atan2(dy, dx) * 180) / Math.PI }
}
const curveD = (a: P, b: P, c: P, d: P) => `M${a[0]} ${a[1]}C${b[0]} ${b[1]} ${c[0]} ${c[1]} ${d[0]} ${d[1]}`

/** Estrela de quatro pontas (brilho). */
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`

// ---------- botânico ----------

function Sprig() {
  const c: [P, P, P, P] = [[14, 94], [30, 70], [52, 40], [88, 10]]
  const leaves = [0.16, 0.27, 0.38, 0.49, 0.6, 0.71, 0.82].map((t, i) => {
    const p = onCurve(...c, t)
    const side = i % 2 ? 1 : -1
    return <Leaf key={t} x={p.x} y={p.y} angle={p.deg + side * 48} len={17 - i * 1.2} w={5.2 - i * 0.35} />
  })
  const tip = onCurve(...c, 1)
  return (
    <>
      <ellipse className="art__wash" cx="52" cy="50" rx="34" ry="30" />
      <path d={curveD(...c)} />
      {leaves}
      <Leaf x={tip.x} y={tip.y} angle={tip.deg} len={9} w={3.2} />
    </>
  )
}

function Flower() {
  const petals = Array.from({ length: 9 }, (_, i) => {
    const a = (i * 360) / 9
    return <ellipse key={i} cx="50" cy="26" rx="4.4" ry="10.5" transform={`rotate(${r1(a)} 50 37)`} />
  })
  return (
    <>
      <circle className="art__wash" cx="50" cy="40" r="26" />
      <path d="M50 49C48 64 53 76 50 95" />
      <Leaf x={49.6} y={80} angle={-150} len={19} w={5.5} />
      <Leaf x={50.6} y={68} angle={-28} len={16} w={4.8} />
      {petals}
      <circle cx="50" cy="37" r="4.6" className="art__fill" />
    </>
  )
}

function Eucalyptus() {
  const c: [P, P, P, P] = [[28, 96], [40, 70], [52, 42], [72, 8]]
  const pairs = [0.18, 0.34, 0.5, 0.66, 0.82].map((t, i) => {
    const p = onCurve(...c, t)
    const rad = ((p.deg + 90) * Math.PI) / 180
    const off = 7.5 - i * 0.7
    const rr = 6.2 - i * 0.8
    return (
      <g key={t}>
        <circle cx={r1(p.x + Math.cos(rad) * off)} cy={r1(p.y + Math.sin(rad) * off)} r={r1(rr)} />
        <circle cx={r1(p.x - Math.cos(rad) * off)} cy={r1(p.y - Math.sin(rad) * off)} r={r1(rr)} />
      </g>
    )
  })
  return (
    <>
      <ellipse className="art__wash" cx="48" cy="52" rx="26" ry="36" transform="rotate(25 48 52)" />
      <path d={curveD(...c)} />
      {pairs}
    </>
  )
}

function Fern() {
  const c: [P, P, P, P] = [[50, 96], [52, 70], [50, 40], [44, 6]]
  const leaflets: ReactNode[] = []
  for (let i = 0; i < 9; i++) {
    const t = 0.14 + i * 0.095
    const p = onCurve(...c, t)
    const len = 19 - i * 1.7
    leaflets.push(<Leaf key={`l${i}`} x={p.x} y={p.y} angle={p.deg - 62} len={len} w={3.4 - i * 0.2} />)
    leaflets.push(<Leaf key={`r${i}`} x={p.x} y={p.y} angle={p.deg + 62} len={len} w={3.4 - i * 0.2} />)
  }
  return (
    <>
      <ellipse className="art__wash" cx="48" cy="50" rx="24" ry="38" />
      <path d={curveD(...c)} />
      {leaflets}
    </>
  )
}

// ---------- céu ----------

function Moon() {
  return (
    <>
      <circle className="art__wash" cx="50" cy="50" r="30" />
      <path d="M56 18A32 32 0 1 0 82 70A25 25 0 1 1 56 18Z" />
      <path className="art__star" d={sparkle(80, 24, 6)} />
      <path className="art__star" d={sparkle(22, 26, 4)} />
      <path className="art__star" d={sparkle(84, 46, 3)} />
      <circle className="art__dot" cx="30" cy="12" r="1" />
      <circle className="art__dot" cx="90" cy="86" r="1" />
      <circle className="art__dot" cx="14" cy="60" r="1" />
    </>
  )
}

function Constellation() {
  const pts: P[] = [[16, 70], [32, 52], [50, 58], [64, 36], [84, 28], [74, 14], [64, 36]]
  return (
    <>
      <ellipse className="art__wash" cx="52" cy="46" rx="36" ry="26" />
      <path className="art__thin art__dash" d={`M${pts.map((p) => p.join(' ')).join('L')}`} />
      {pts.slice(0, 6).map(([x, y], i) => (
        <circle key={i} className="art__fill" cx={x} cy={y} r={i === 3 ? 2.6 : 1.8} />
      ))}
      <path className="art__star" d={sparkle(30, 84, 5)} />
      <path className="art__star" d={sparkle(86, 66, 3.5)} />
    </>
  )
}

function Sun() {
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i * Math.PI * 2) / 16
    const r0 = 21
    const r = i % 2 ? 29 : 34
    return <path key={i} d={`M${r1(50 + Math.cos(a) * r0)} ${r1(50 + Math.sin(a) * r0)}L${r1(50 + Math.cos(a) * r)} ${r1(50 + Math.sin(a) * r)}`} />
  })
  return (
    <>
      <circle className="art__wash" cx="50" cy="50" r="28" />
      <circle cx="50" cy="50" r="16" />
      <circle className="art__thin" cx="50" cy="50" r="11" />
      {rays}
    </>
  )
}

function Cloud() {
  return (
    <>
      <ellipse className="art__wash" cx="50" cy="56" rx="38" ry="22" />
      <path d="M22 70C12 70 12 56 22 56C21 46 34 42 40 49C43 36 62 34 66 47C76 42 88 52 82 61C90 64 87 72 80 72Z" />
      <path className="art__thin" d="M34 80L31 87M50 80L47 89M66 80L63 87" />
      <path className="art__star" d={sparkle(78, 20, 5)} />
      <path className="art__star" d={sparkle(26, 22, 3.5)} />
    </>
  )
}

// ---------- café ----------

function Cup() {
  return (
    <>
      <ellipse className="art__wash" cx="50" cy="64" rx="32" ry="24" />
      <path d="M27 50L31 79Q32 86 39 86L61 86Q68 86 69 79L73 50Z" />
      <path d="M72 57C85 55 86 73 70 72" />
      <ellipse cx="50" cy="89" rx="30" ry="4" />
      <path className="art__thin" d="M41 42C35 34 47 28 41 18M51 42C45 34 57 28 51 16M61 42C55 35 66 30 61 22" />
      <path className="art__thin" d="M37 62C45 66 55 66 64 62" />
    </>
  )
}

function Book() {
  return (
    <>
      <ellipse className="art__wash" cx="50" cy="56" rx="38" ry="24" />
      <path d="M50 82C38 74 24 74 10 78L10 36C24 31 38 32 50 40Z" />
      <path d="M50 82C62 74 76 74 90 78L90 36C76 31 62 32 50 40Z" />
      <path className="art__thin" d="M18 48C27 45 35 45 42 49M18 56C27 53 35 53 42 57M18 64C27 61 35 61 42 65M58 49C65 45 73 45 82 48M58 57C65 53 73 53 82 56" />
      <path d="M70 30L70 52L74 48L78 52L78 30" className="art__ribbon" />
    </>
  )
}

function Plant() {
  return (
    <>
      <ellipse className="art__wash" cx="50" cy="56" rx="30" ry="36" />
      <Leaf x={50} y={68} angle={-92} len={36} w={9} />
      <Leaf x={49} y={69} angle={-128} len={30} w={8} />
      <Leaf x={51} y={69} angle={-55} len={30} w={8} />
      <Leaf x={48} y={70} angle={-160} len={22} w={6} />
      <Leaf x={52} y={70} angle={-20} len={22} w={6} />
      <path d="M33 70L67 70L63 94L37 94Z" />
      <path className="art__thin" d="M35 77L65 77" />
    </>
  )
}

function Candle() {
  return (
    <>
      <ellipse className="art__wash" cx="50" cy="48" rx="22" ry="34" />
      <path d="M41 52L41 90L59 90L59 52Z" />
      <path className="art__thin" d="M41 52C45 56 47 54 48 58C49 54 55 56 59 52" />
      <path d="M50 52L50 46" />
      <path className="art__fill art__flame" d="M50 24C57 33 57 42 50 45C43 42 43 33 50 24Z" />
      <ellipse cx="50" cy="91" rx="22" ry="3.5" />
      <path className="art__star" d={sparkle(72, 30, 3.5)} />
    </>
  )
}

const DRAWINGS: Record<Exclude<ArtTheme, 'nenhum'>, (() => ReactNode)[]> = {
  botanico: [Sprig, Flower, Eucalyptus, Fern],
  celeste: [Moon, Constellation, Sun, Cloud],
  cafe: [Cup, Book, Plant, Candle],
}

interface ArtProps {
  /** qual desenho do tema (o número escolhe um dos quatro) */
  seed: number
  className?: string
  /** força um tema (pré-visualização nos ajustes) */
  theme?: ArtTheme
}

/** Desenho do tema escolhido em Ajustes (some com "sem desenhos"). */
export function PageArt({ seed, className, theme }: ArtProps) {
  const chosen = useAgenda((s) => s.settings.art)
  const t = theme ?? chosen ?? 'botanico'
  const id = useId().replace(/[^a-zA-Z0-9]/g, '')
  if (t === 'nenhum') return null
  const list = DRAWINGS[t]
  const n = Math.floor(seed)
  const Drawing = list[((n % list.length) + list.length) % list.length]
  return (
    <svg className={cls('art', `art--${t}`, className)} viewBox="0 0 100 100" aria-hidden style={{ ['--wc' as string]: `url(#wc${id})` }}>
      <defs>
        {/* borda irregular de aquarela */}
        <filter id={`wc${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="3" seed={Math.abs(Math.floor(seed)) % 9} />
          <feDisplacementMap in="SourceGraphic" scale="9" />
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
      </defs>
      <Drawing />
    </svg>
  )
}

/** Arabesco pequeno (divisor das frases). */
export function Flourish({ className }: { className?: string }) {
  return (
    <svg className={cls('flourish', className)} viewBox="0 0 120 12" aria-hidden>
      <path d="M2 6C18 1 30 11 46 6C52 4 55 4 57 6M118 6C102 1 90 11 74 6C68 4 65 4 63 6" />
      <path className="flourish__gem" d="M60 2L64 6L60 10L56 6Z" />
    </svg>
  )
}
