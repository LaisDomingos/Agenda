import { useAgenda } from '../../store/agenda'
import { cls } from '../../lib/utils'
import { Flourish } from './Art'

/** Frase impressa na página, com arabesco (some com "frases" desligado em Ajustes). */
export function Quote({ text, className, plain }: { text: string; className?: string; plain?: boolean }) {
  const on = useAgenda((s) => s.settings.quotes ?? true)
  if (!on) return null
  return (
    <figure className={cls('quote', className)}>
      {!plain && <Flourish />}
      <blockquote>{text}</blockquote>
    </figure>
  )
}
