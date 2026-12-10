import { useSyncExternalStore } from 'react'
import { nowHM, todayKey } from './dates'

// Um relógio só para o app todo: "hoje" vira à meia-noite e os alertas sabem a hora.
let snap = { today: todayKey(), hm: nowHM() }
const subs = new Set<() => void>()
let timer: number | undefined

function tick() {
  const today = todayKey()
  const hm = nowHM()
  if (today !== snap.today || hm !== snap.hm) {
    snap = { today, hm }
    subs.forEach((f) => f())
  }
}

function subscribe(cb: () => void) {
  subs.add(cb)
  if (timer === undefined) {
    tick()
    timer = window.setInterval(tick, 15_000)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('focus', tick)
  }
  return () => {
    subs.delete(cb)
    if (subs.size === 0 && timer !== undefined) {
      window.clearInterval(timer)
      timer = undefined
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('focus', tick)
    }
  }
}

export const useToday = () => useSyncExternalStore(subscribe, () => snap.today)
export const useNowHM = () => useSyncExternalStore(subscribe, () => snap.hm)
