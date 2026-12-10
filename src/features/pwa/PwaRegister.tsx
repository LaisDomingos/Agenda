import { useEffect } from 'react'
import { create } from 'zustand'
import { useRegisterSW } from 'virtual:pwa-register/react'

interface PwaState {
  needRefresh: boolean
  update: () => void
  dismiss: () => void
}

export const usePwa = create<PwaState>(() => ({ needRefresh: false, update: () => {}, dismiss: () => {} }))

/** Registra o service worker e avisa quando há versão nova da agenda. */
export function PwaRegister() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      if (reg) window.setInterval(() => void reg.update().catch(() => {}), 60 * 60 * 1000)
    },
  })

  useEffect(() => {
    usePwa.setState({
      needRefresh,
      update: () => void updateServiceWorker(true),
      dismiss: () => setNeedRefresh(false),
    })
  }, [needRefresh, updateServiceWorker, setNeedRefresh])

  return null
}
