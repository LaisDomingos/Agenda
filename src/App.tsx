import { useEffect, useRef, useState } from 'react'
import { useAuth } from './auth/AuthProvider'
import { Cover } from './features/cover/Cover'
import { Notebook } from './features/book/Notebook'
import { PwaRegister } from './features/pwa/PwaRegister'
import { lastCoverColor, openUserAgenda, paperClasses, useAgenda } from './store/agenda'
import { startSync, stopSync } from './sync/sync'

export function App() {
  const { status, user, recovery } = useAuth()
  const [readyFor, setReadyFor] = useState<string | null>(null)
  const [opened, setOpened] = useState(false)
  const [fromLogin, setFromLogin] = useState(false)
  const prevStatus = useRef(status)
  const skipCover = useAgenda((s) => s.settings.skipCover)
  const cover = useAgenda((s) => s.settings.cover)
  const coverMark = useAgenda((s) => s.settings.coverMark ?? 'gravado')
  const paperClass = useAgenda((s) => paperClasses(s.settings))
  // atalho do ícone ou toque numa notificação: abre direto, sem capa
  const [deepLink] = useState(() => new URLSearchParams(window.location.search).has('abrir'))

  useEffect(() => {
    if (prevStatus.current === 'signedOut' && status === 'signedIn') setFromLogin(true)
    if (status === 'signedOut') setOpened(false)
    prevStatus.current = status
  }, [status])

  const userId = user?.id ?? null
  const cloud = !!user && !user.local
  useEffect(() => {
    if (!userId) {
      setReadyFor(null)
      return
    }
    let alive = true
    void openUserAgenda(userId).then(() => {
      if (!alive) return
      setReadyFor(userId)
      // com o Supabase: a agenda deste aparelho passa a sincronizar com o banco
      if (cloud) startSync(userId)
    })
    return () => {
      alive = false
      stopSync()
    }
  }, [userId, cloud])

  const ready = !!userId && readyFor === userId

  if (status === 'loading') return <div className="splash" />

  return (
    <>
      <PwaRegister />
      {ready && !recovery && (opened || skipCover || deepLink) ? (
        <Notebook />
      ) : (
        <Cover
          color={ready ? cover : lastCoverColor()}
          mark={ready ? coverMark : 'etiqueta'}
          paperClass={ready ? paperClass : undefined}
          name={user?.name ?? null}
          ready={ready}
          recovery={recovery}
          autoOpen={fromLogin}
          onOpened={() => setOpened(true)}
        />
      )}
    </>
  )
}
