import { useEffect, useLayoutEffect, type ReactNode } from 'react'
import { FlipBook } from './FlipBook'
import { IndexTabs, MobileIndexTabs, PageCorners, Ribbon, ViewTabs } from './Chrome'
import { WeekLeftPage, WeekRightPage } from '../pages/WeekPages'
import { DayPage, WeekendPage } from '../pages/DayPage'
import { WeekOverviewPage } from '../pages/WeekOverviewPage'
import { RoutineListPage, RoutineNewPage } from '../pages/RoutinePages'
import { SettingsAlertsPage, SettingsBookPage } from '../pages/SettingsPages'
import { StatsMainPage, StatsRoutinesPage } from '../pages/StatsPages'
import { GoalsListPage, GoalsNewPage } from '../pages/GoalsPages'
import { TaskEditor } from '../tasks/TaskEditor'
import { RoutineEditor } from '../tasks/RoutineEditor'
import { DayReview } from '../review/DayReview'
import { SundayPlanner } from '../review/SundayPlanner'
import { PostIts } from '../review/PostIts'
import { useReminders } from '../review/useReminders'
import { Toaster } from '../ui/Toaster'
import { REDUCED_MOTION, SPREAD_QUERY, useMediaQuery } from '../../lib/hooks'
import { OPEN_EVENT } from '../../lib/notify'
import { isTypingTarget } from '../../lib/utils'
import { shiftDay, todayKey, weekdayOf, weekOf } from '../../lib/dates'
import { paperClasses, useAgenda } from '../../store/agenda'
import { coverClasses } from '../../store/types'
import { flipBy, goToday, neighborPage, useNav, type Dir, type PageKey } from '../../store/nav'
import { anySheetOpen, openPlanner, openReview } from '../../store/ui'

function renderSpread(k: PageKey): { left: ReactNode; right: ReactNode } {
  switch (k.t) {
    case 'routine':
      return { left: <RoutineListPage />, right: <RoutineNewPage /> }
    case 'goals':
      return { left: <GoalsListPage />, right: <GoalsNewPage /> }
    case 'stats':
      return { left: <StatsMainPage />, right: <StatsRoutinesPage /> }
    case 'settings':
      return { left: <SettingsAlertsPage />, right: <SettingsBookPage /> }
    case 'week':
    case 'overview': {
      return { left: <WeekLeftPage week={k.week} />, right: <WeekRightPage week={k.week} /> }
    }
    case 'day': {
      const week = weekOf(k.date)
      return { left: <WeekLeftPage week={week} />, right: <WeekRightPage week={week} /> }
    }
    case 'days': {
      // seg | ter, qua | qui, sex | sáb+dom
      const next = shiftDay(k.date, 1)
      return {
        left: <DayPage date={k.date} />,
        right: weekdayOf(next) === 6 ? <WeekendPage saturday={next} /> : <DayPage date={next} />,
      }
    }
  }
}

function renderSingle(k: PageKey): ReactNode {
  switch (k.t) {
    case 'routine':
      return (
        <>
          <RoutineListPage />
          <hr className="page-split" />
          <RoutineNewPage />
        </>
      )
    case 'goals':
      return (
        <>
          <GoalsListPage />
          <hr className="page-split" />
          <GoalsNewPage />
        </>
      )
    case 'stats':
      return (
        <>
          <StatsMainPage />
          <hr className="page-split" />
          <StatsRoutinesPage />
        </>
      )
    case 'settings':
      return (
        <>
          <SettingsAlertsPage />
          <hr className="page-split" />
          <SettingsBookPage />
        </>
      )
    case 'day':
    case 'days':
      return <DayPage date={k.date} miniWeek />
    case 'week':
    case 'overview':
      return <WeekOverviewPage week={k.week} />
  }
}

function neighbor(k: PageKey, dir: Dir) {
  const { mode, view, lastAgenda } = useNav.getState()
  return neighborPage(k, dir, mode, view, lastAgenda)
}

/** "?abrir=hoje|revisao|planejar" (atalhos do ícone e toque nas notificações). */
function openFromUrl(url: string) {
  const params = new URL(url, window.location.origin).searchParams
  const what = params.get('abrir')
  if (!what) return
  if (what === 'hoje') goToday()
  if (what === 'revisao') openReview(params.get('dia') || todayKey())
  if (what === 'planejar') openPlanner()
  if (what === 'metas') useNav.getState().go({ t: 'goals' })
}

function useDeepLinks() {
  useEffect(() => {
    if (window.location.search) {
      openFromUrl(window.location.href)
      window.history.replaceState(null, '', window.location.pathname)
    }
    const onEvent = (e: Event) => openFromUrl(String((e as CustomEvent).detail ?? '/'))
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'agenda:abrir') openFromUrl(String(e.data.url ?? '/'))
    }
    window.addEventListener(OPEN_EVENT, onEvent)
    navigator.serviceWorker?.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener(OPEN_EVENT, onEvent)
      navigator.serviceWorker?.removeEventListener('message', onMessage)
    }
  }, [])
}

function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target) || anySheetOpen()) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') flipBy(1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') flipBy(-1)
      else if (e.key === 'h' || e.key === 'H') goToday()
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export function Notebook() {
  const wide = useMediaQuery(SPREAD_QUERY)
  const reduced = useMediaQuery(REDUCED_MOTION)
  const mode = useNav((s) => s.mode)
  const page = useNav((s) => s.page)
  const go = useNav((s) => s.go)
  const setMode = useNav((s) => s.setMode)
  const setView = useNav((s) => s.setView)
  const spreadView = useAgenda((s) => s.settings.spreadView)
  const cover = useAgenda((s) => s.settings.cover)
  const paper = useAgenda((s) => s.settings.paper)
  const paperClass = useAgenda((s) => paperClasses(s.settings))

  useLayoutEffect(() => setMode(wide ? 'spread' : 'single'), [wide, setMode])
  useLayoutEffect(() => setView(spreadView ?? 'semana'), [spreadView, setView])
  // as folhas (detalhes, revisão…) abrem fora do livro: levam junto a cor da capa e o tipo de papel
  useLayoutEffect(() => {
    const classes = [...coverClasses(cover).split(' '), `papel--${paper}`, ...paperClass.split(' ')]
    document.body.classList.add(...classes)
    return () => document.body.classList.remove(...classes)
  }, [cover, paper, paperClass])
  useReminders()
  useDeepLinks()
  useKeyboard()

  return (
    <div className={`desk desk--${mode} ${coverClasses(cover)} papel--${paper} ${paperClass}`}>
      <main className={`book book--${mode}`}>
        <span className="skin" aria-hidden />
        <div className="book__block">
          <FlipBook
            key={mode}
            mode={mode}
            page={page}
            neighbor={neighbor}
            onFlip={go}
            renderSpread={renderSpread}
            renderSingle={renderSingle}
            reducedMotion={reduced}
          />
          <PageCorners />
        </div>
        {mode === 'spread' ? (
          <>
            <ViewTabs />
            <IndexTabs />
          </>
        ) : (
          <MobileIndexTabs />
        )}
        <Ribbon />
      </main>
      <PostIts />
      <TaskEditor />
      <RoutineEditor />
      <DayReview />
      <SundayPlanner />
      <Toaster />
    </div>
  )
}
