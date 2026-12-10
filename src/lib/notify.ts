export type PermissionState = NotificationPermission | 'unsupported'

export function notificationPermission(): PermissionState {
  return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
}

export async function askNotificationPermission(): Promise<PermissionState> {
  if (!('Notification' in window)) return 'unsupported'
  try {
    return await Notification.requestPermission()
  } catch {
    return Notification.permission
  }
}

/** Abre a agenda num lugar (revisão, planejamento…) quando a notificação é tocada. */
export const OPEN_EVENT = 'agenda:abrir'

export async function notify(title: string, body: string, opts: { tag?: string; url?: string } = {}): Promise<boolean> {
  if (notificationPermission() !== 'granted') return false
  const options: NotificationOptions = {
    body,
    tag: opts.tag,
    icon: '/pwa-192x192.png',
    badge: '/pwa-64x64.png',
    data: { url: opts.url ?? '/' },
  }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) {
      await reg.showNotification(title, options)
      return true
    }
  } catch {
    /* cai para a notificação simples */
  }
  try {
    const n = new Notification(title, options)
    n.onclick = () => {
      window.focus()
      window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: opts.url ?? '/' }))
      n.close()
    }
    return true
  } catch {
    return false
  }
}

type BadgeNavigator = Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> }

/** Número no ícone do app instalado: quantas coisas faltam riscar hoje. */
export function updateBadge(count: number) {
  const nav = navigator as BadgeNavigator
  try {
    if (count > 0) nav.setAppBadge?.(count)?.catch(() => {})
    else nav.clearAppBadge?.()?.catch(() => {})
  } catch {
    /* sem suporte a badge */
  }
}
