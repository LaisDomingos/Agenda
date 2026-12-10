import type { DateKey } from '../lib/dates'

export interface Task {
  id: string
  date: DateKey
  title: string
  /** 'HH:mm', ou null quando a tarefa não tem horário */
  time: string | null
  /** fim opcional ('HH:mm'); só existe quando há horário de início */
  endTime?: string | null
  /** observação: dá para escrever a qualquer momento, mesmo depois de planejado */
  note: string
  done: boolean
  /** marcada como "não feita" (X vermelho): não fica mais pendente */
  missed?: boolean
  /** dia original quando a tarefa foi passada para a frente */
  carriedFrom: DateKey | null
  createdAt: number
  updatedAt: number
}

/** Meta do ano: sim/não (target null) ou com número (ex.: ler 12 livros). */
export interface Goal {
  id: string
  year: number
  title: string
  /** quantas vezes/unidades; null = meta de sim ou não */
  target: number | null
  /** quanto já foi (metas com número) */
  progress: number
  /** cumprida (metas sim/não); nas com número vale progress >= target */
  done: boolean
  /** marcada como não cumprida (X vermelho) */
  missed?: boolean
  note: string
  createdAt: number
  updatedAt: number
}

/** Tarefa que entra sozinha em todos os dias escolhidos. */
export interface Routine {
  id: string
  title: string
  time: string | null
  endTime?: string | null
  /** 0 = domingo … 6 = sábado */
  weekdays: number[]
  startDate: DateKey
  /** último dia em que aparece (null = continua) */
  endDate: DateKey | null
  createdAt: number
  updatedAt: number
}

/** Como a rotina ficou num dia específico. */
export interface RoutineEntry {
  done: boolean
  /** "não feito" naquele dia */
  missed?: boolean
  note: string
  skipped: boolean
  updatedAt: number
}

/** Capas: couro (as 7 primeiras), linho e estampadas. */
export const COVER_COLORS = [
  'vinho',
  'marinho',
  'oliva',
  'caramelo',
  'terracota',
  'grafite',
  'rosa',
  'salvia',
  'areia',
  'floral',
  'noite',
  'marmore',
  'kraft',
] as const
export type CoverColor = (typeof COVER_COLORS)[number]

export type CoverMaterial = 'couro' | 'linho' | 'estampa'
export const COVER_INFO: Record<CoverColor, { name: string; material: CoverMaterial }> = {
  vinho: { name: 'Couro vinho', material: 'couro' },
  marinho: { name: 'Couro marinho', material: 'couro' },
  oliva: { name: 'Couro oliva', material: 'couro' },
  caramelo: { name: 'Couro caramelo', material: 'couro' },
  terracota: { name: 'Couro terracota', material: 'couro' },
  grafite: { name: 'Couro grafite', material: 'couro' },
  rosa: { name: 'Couro rosé', material: 'couro' },
  salvia: { name: 'Linho sálvia', material: 'linho' },
  areia: { name: 'Linho areia', material: 'linho' },
  floral: { name: 'Jardim', material: 'estampa' },
  noite: { name: 'Céu de noite', material: 'estampa' },
  marmore: { name: 'Mármore', material: 'estampa' },
  kraft: { name: 'Kraft', material: 'estampa' },
}

/** Classes que vestem a capa (cor + material). */
export const coverClasses = (c: CoverColor) => `capa--${c} mat--${COVER_INFO[c]?.material ?? 'couro'}`

/** Na capa: etiqueta colada ou o nome gravado em dourado. */
export type CoverMark = 'etiqueta' | 'gravado'

/** Desenhos nas páginas. */
export const ART_THEMES = ['botanico', 'celeste', 'cafe', 'nenhum'] as const
export type ArtTheme = (typeof ART_THEMES)[number]

export const PAPER_TONES = ['marfim', 'branco', 'polen'] as const
export type PaperTone = (typeof PAPER_TONES)[number]

export const PAPER_STYLES = ['pautado', 'pontilhado', 'quadriculado'] as const
export type PaperStyle = (typeof PAPER_STYLES)[number]

/** Livro aberto: a semana inteira numa dupla, ou um dia por página */
export type SpreadView = 'semana' | 'dias'

export interface Settings {
  dailyReview: boolean
  /** 'HH:mm' em que a revisão do dia aparece */
  dailyReviewTime: string
  sundayReminder: boolean
  sundayReminderTime: string
  /** em janeiro, lembrar de anotar as metas do ano */
  yearGoals: boolean
  cover: CoverColor
  coverMark: CoverMark
  paper: PaperStyle
  paperTone: PaperTone
  /** bordas das folhas douradas */
  gilded: boolean
  art: ArtTheme
  /** frase do dia e da semana */
  quotes: boolean
  skipCover: boolean
  spreadView: SpreadView
}

export interface Meta {
  /** último dia cuja revisão foi fechada (ou dispensada) */
  reviewedUntil: DateKey | null
  /** último dia em que o aviso da revisão foi dado */
  notifiedReview: DateKey | null
  notifiedSunday: DateKey | null
  /** segunda-feira da última semana planejada */
  plannedWeek: DateKey | null
  /** dia em que o lembrete de planejamento foi dispensado */
  dismissedPlan: DateKey | null
  /** ano cujo aviso de metas foi resolvido/dispensado */
  dismissedGoals?: number | null
  /** ano cujo aviso de metas já foi como notificação */
  notifiedGoals?: number | null
}
