import { useEffect } from 'react'
import { nowHM, toKey, weekdayOf } from '../../lib/dates'
import { notify, updateBadge } from '../../lib/notify'
import { useAgenda, type AgendaState } from '../../store/agenda'
import { buildDayItems, isPending } from '../../store/items'
import { planTarget } from './SundayPlanner'
import { newYearGoals } from '../../store/goals'

const pendingOn = (s: AgendaState, date: string) => buildDayItems(s, date).filter(isPending)

/**
 * Relógio dos lembretes (enquanto a agenda está aberta):
 * - revisão do dia no horário escolhido, se ainda falta riscar algo;
 * - domingo, no horário escolhido, lembrete de planejar a semana;
 * - em janeiro, lembrete de anotar as metas do ano (e fechar as do ano anterior);
 * - número no ícone do app com o que falta hoje.
 * Com a agenda na tela, o aviso é o bilhete colado na página; a notificação do sistema
 * só vai quando a agenda está aberta em segundo plano.
 */
export function useReminders() {
  useEffect(() => {
    const check = () => {
      const s = useAgenda.getState()
      const now = new Date()
      const today = toKey(now)
      const hm = nowHM(now)
      const pending = pendingOn(s, today)
      const hidden = document.visibilityState === 'hidden'
      const { settings, meta, updateMeta } = s

      updateBadge(pending.length)

      const reviewed = !!meta.reviewedUntil && meta.reviewedUntil >= today
      if (settings.dailyReview && hm >= settings.dailyReviewTime && pending.length > 0 && !reviewed && meta.notifiedReview !== today) {
        updateMeta({ notifiedReview: today })
        if (hidden) {
          const titles = pending.slice(0, 3).map((i) => i.title).join(', ')
          const more = pending.length > 3 ? ` e mais ${pending.length - 3}` : ''
          void notify(`Faltam ${pending.length} hoje`, `${titles}${more}. Feito ou não feito?`, {
            tag: 'revisao',
            url: `/?abrir=revisao&dia=${today}`,
          })
        }
      }

      const target = planTarget(today)
      if (
        weekdayOf(today) === 0 &&
        settings.sundayReminder &&
        hm >= settings.sundayReminderTime &&
        meta.notifiedSunday !== today &&
        meta.plannedWeek !== target
      ) {
        updateMeta({ notifiedSunday: today })
        if (hidden) void notify('Domingo de planejar', 'Abra a agenda e organize a semana que vem.', { tag: 'domingo', url: '/?abrir=planejar' })
      }

      const ny = newYearGoals(s, today)
      if (ny && hm >= '09:00' && meta.notifiedGoals !== ny.year) {
        updateMeta({ notifiedGoals: ny.year })
        if (hidden)
          void notify(
            ny.current ? `Metas de ${ny.year - 1} em aberto` : `Metas de ${ny.year}`,
            ny.current ? 'Marque o que foi cumprido ou não.' : 'Ano novo! Abra a agenda e anote suas metas para o ano.',
            { tag: 'metas', url: '/?abrir=metas' },
          )
      }
    }

    check()
    const id = window.setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)
    // o número do ícone acompanha cada risco
    const unsub = useAgenda.subscribe((s, prev) => {
      if (s.tasks !== prev.tasks || s.entries !== prev.entries || s.routines !== prev.routines) {
        updateBadge(pendingOn(s, toKey(new Date())).length)
      }
    })
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', check)
      unsub()
    }
  }, [])
}

