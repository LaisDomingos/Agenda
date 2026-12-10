import { useRef, useSyncExternalStore } from 'react'

/** Livro aberto (duas páginas) só quando cabe com folga. */
export const SPREAD_QUERY = '(min-width: 1000px) and (min-height: 620px)'
export const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Guarda o último valor não nulo (para o conteúdo continuar visível enquanto a folha fecha). */
export function useLatched<T>(value: T | null): T | null {
  const ref = useRef<T | null>(value)
  if (value !== null) ref.current = value
  return ref.current
}
