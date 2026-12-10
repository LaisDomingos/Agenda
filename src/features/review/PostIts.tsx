import { X } from 'lucide-react'
import { useNowHM, useToday } from '../../lib/clock'
import { plural } from '../../lib/utils'
import { shiftDay, weekdayOf, type DateKey } from '../../lib/dates'
import { useAgenda } from '../../store/agenda'
import { dayStats, useDayItems } from '../../store/items'
import { openPlanner, openReview } from '../../store/ui'
import { useNav } from '../../store/nav'
import { usePwa } from '../pwa/PwaRegister'
import { planTarget } from './SundayPlanner'
import { newYearGoals, useGoalsYear } from '../../store/goals'

interface Note {
  id: string
  tone: 'yellow' | 'pink' | 'blue'
  title: string
  body: string
  action: { label: string; run: () => void }
  onClose: () => void
}

/** Bilhetes colados na agenda: revisão do dia, domingo de planejar e versão nova. */
export function PostIts() {
  const today = useToday()
  const hm = useNowHM()
  const yesterday = shiftDay(today, -1)
  const settings = useAgenda((s) => s.settings)
  const meta = useAgenda((s) => s.meta)
  const goals = useAgenda((s) => s.goals)
  const updateMeta = useAgenda((s) => s.updateMeta)
  const pendingToday = dayStats(useDayItems(today)).pending
  const pendingYesterday = dayStats(useDayItems(yesterday)).pending
  const pwa = usePwa()
  // no celular, nas páginas de rotina/ajustes o bilhete cobriria o formulário
  const hidden = useNav((s) => s.mode === 'single' && (s.page.t === 'routine' || s.page.t === 'settings' || s.page.t === 'goals'))

  const reviewed = (d: DateKey) => !!meta.reviewedUntil && meta.reviewedUntil >= d
  const notes: Note[] = []

  if (pwa.needRefresh) {
    notes.push({
      id: 'update',
      tone: 'blue',
      title: 'Agenda nova chegou',
      body: 'Tem uma versão mais nova esperando.',
      action: { label: 'Atualizar', run: pwa.update },
      onClose: pwa.dismiss,
    })
  }

  if (pendingYesterday > 0 && !reviewed(yesterday)) {
    notes.push({
      id: 'ontem',
      tone: 'yellow',
      title: `Ontem ${plural(pendingYesterday, 'ficou 1 pendente', `ficaram ${pendingYesterday} pendentes`)}`,
      body: 'Feito, não feito ou passa para hoje?',
      action: { label: 'Revisar ontem', run: () => openReview(yesterday) },
      onClose: () => updateMeta({ reviewedUntil: yesterday }),
    })
  } else if (settings.dailyReview && hm >= settings.dailyReviewTime && pendingToday > 0 && !reviewed(today)) {
    notes.push({
      id: 'hoje',
      tone: 'yellow',
      title: `${plural(pendingToday, 'Falta 1', `Faltam ${pendingToday}`)} hoje`,
      body: 'Feito ou não feito?',
      action: { label: 'Revisar o dia', run: () => openReview(today) },
      onClose: () => updateMeta({ reviewedUntil: today }),
    })
  }

  const wd = weekdayOf(today)
  const target = planTarget(today)
  const sundayTime = wd === 0 && hm >= settings.sundayReminderTime
  if (settings.sundayReminder && (sundayTime || wd === 1) && meta.plannedWeek !== target && meta.dismissedPlan !== today) {
    notes.push({
      id: 'domingo',
      tone: 'pink',
      title: wd === 0 ? 'Domingo de planejar' : 'Semana sem plano',
      body: wd === 0 ? 'Bora organizar a semana que vem?' : 'Ainda dá tempo de planejar esta semana.',
      action: { label: 'Planejar a semana', run: openPlanner },
      onClose: () => updateMeta({ dismissedPlan: today }),
    })
  }

  const ny = newYearGoals({ goals, settings, meta }, today)
  if (ny) {
    const openGoals = (year: number) => {
      useGoalsYear.getState().setYear(year)
      useNav.getState().go({ t: 'goals' })
    }
    const closePrev = ny.openPrev > 0
    notes.push({
      id: 'metas',
      tone: 'blue',
      title: ny.current ? `Metas de ${ny.year - 1} em aberto` : `Metas de ${ny.year}`,
      body: ny.current
        ? `${plural(ny.openPrev, 'Ficou 1 meta', `Ficaram ${ny.openPrev} metas`)} sem resposta. Cumpriu ou não?`
        : closePrev
          ? `Ano novo! Anote as metas de ${ny.year} e feche as de ${ny.year - 1}.`
          : 'Ano novo! Que tal anotar suas metas para o ano?',
      action: ny.current
        ? { label: `Ver ${ny.year - 1}`, run: () => openGoals(ny.year - 1) }
        : { label: 'Anotar metas', run: () => openGoals(ny.year) },
      onClose: () => updateMeta({ dismissedGoals: ny.year }),
    })
  }

  if (notes.length === 0 || hidden) return null
  return (
    <div className="postits" aria-live="polite">
      {notes.slice(0, 2).map((n, i) => (
        <aside key={n.id} className={`postit postit--${n.tone}`} style={{ ['--tilt' as string]: i % 2 ? '1.6deg' : '-2deg' }}>
          <button type="button" className="postit__close" onClick={n.onClose} aria-label="Dispensar bilhete">
            <X size={15} />
          </button>
          <p className="postit__title">{n.title}</p>
          <p className="postit__body">{n.body}</p>
          <button type="button" className="postit__action" onClick={n.action.run}>
            {n.action.label} →
          </button>
        </aside>
      ))}
    </div>
  )
}
