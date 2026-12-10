import { useToday } from '../../lib/clock'
import { cls } from '../../lib/utils'
import { weekOf, type DateKey } from '../../lib/dates'
import { flipBy, goAgenda, goToday, isAgendaPage, useNav, type PageKey, type SpreadView } from '../../store/nav'
import { useAgenda } from '../../store/agenda'

function weekOfPage(page: PageKey): DateKey | null {
  if (page.t === 'week' || page.t === 'overview') return page.week
  if (page.t === 'day' || page.t === 'days') return weekOf(page.date)
  return null
}

/** Celular: divisórias coloridas saindo da borda direita do caderno. */
export function MobileIndexTabs() {
  const page = useNav((s) => s.page)
  const go = useNav((s) => s.go)
  const today = useToday()
  const current = page.t === 'goals' ? 'metas' : page.t === 'routine' ? 'rotina' : page.t === 'stats' ? 'balanco' : page.t === 'settings' ? 'ajustes' : page.t === 'overview' ? 'semana' : 'agenda'

  const goOverview = () => {
    const { lastAgenda } = useNav.getState()
    const week = weekOfPage(page) ?? weekOfPage(lastAgenda) ?? weekOf(today)
    go({ t: 'overview', week })
  }

  const tabs = [
    { id: 'semana', label: 'Semana', run: goOverview },
    { id: 'metas', label: 'Metas', run: () => go({ t: 'goals' }) },
    { id: 'rotina', label: 'Rotina', run: () => go({ t: 'routine' }) },
    { id: 'balanco', label: 'Balanço', run: () => go({ t: 'stats' }) },
    { id: 'ajustes', label: 'Ajustes', run: () => go({ t: 'settings' }) },
  ]
  return (
    <nav className="tabs tabs--single" aria-label="Seções da agenda">
      {tabs.map((t) => (
        <button key={t.id} type="button" className={cls('tab', `tab--${t.id}`, current === t.id && 'is-active')} onClick={t.run} aria-current={current === t.id ? 'page' : undefined}>
          {t.label}
        </button>
      ))}
    </nav>
  )
}

/** Abas de divisória saindo da lateral do livro aberto. */
export function IndexTabs() {
  const page = useNav((s) => s.page)
  const go = useNav((s) => s.go)
  const current = page.t === 'goals' ? 'metas' : page.t === 'routine' ? 'rotina' : page.t === 'stats' ? 'balanco' : page.t === 'settings' ? 'ajustes' : 'agenda'
  const tabs = [
    { id: 'agenda', label: 'Agenda', run: goAgenda },
    { id: 'metas', label: 'Metas', run: () => go({ t: 'goals' }) },
    { id: 'rotina', label: 'Rotina', run: () => go({ t: 'routine' }) },
    { id: 'balanco', label: 'Balanço', run: () => go({ t: 'stats' }) },
    { id: 'ajustes', label: 'Ajustes', run: () => go({ t: 'settings' }) },
  ]
  return (
    <nav className="tabs" aria-label="Seções da agenda">
      {tabs.map((t) => (
        <button key={t.id} type="button" className={cls('tab', `tab--${t.id}`, current === t.id && 'is-active')} onClick={t.run} aria-current={current === t.id ? 'page' : undefined}>
          {t.label}
        </button>
      ))}
    </nav>
  )
}

/** Abas do lado esquerdo do livro aberto: ver a semana inteira ou um dia por folha. */
export function ViewTabs() {
  const view = useAgenda((s) => s.settings.spreadView ?? 'semana')
  const update = useAgenda((s) => s.updateSettings)
  const onAgenda = useNav((s) => isAgendaPage(s.page))
  const tabs: { id: SpreadView; label: string; title: string }[] = [
    { id: 'semana', label: 'Semana', title: 'A semana inteira em duas páginas' },
    { id: 'dias', label: 'Dias', title: 'Um dia por folha' },
  ]
  return (
    <nav className="tabs tabs--left" aria-label="Como ver a semana">
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          className={cls('tab', 'tab--view', onAgenda && view === t.id && 'is-active')}
          onClick={() => {
            update({ spreadView: t.id })
            if (!onAgenda) goAgenda()
          }}
          aria-pressed={view === t.id}
          title={t.title}
        >
          {t.label}
        </button>
      ))}
    </nav>
  )
}

/** Fitinha marcadora: leva para hoje. */
export function Ribbon() {
  return (
    <button type="button" className="ribbon" onClick={goToday} aria-label="Ir para hoje" title="Ir para hoje">
      <span>hoje</span>
    </button>
  )
}

/** Orelhas nos cantos de baixo das páginas: clicar vira a página. */
export function PageCorners() {
  return (
    <>
      <button type="button" className="corner corner--prev" onClick={() => flipBy(-1)} aria-label="Virar para a página anterior" />
      <button type="button" className="corner corner--next" onClick={() => flipBy(1)} aria-label="Virar para a próxima página" />
    </>
  )
}
