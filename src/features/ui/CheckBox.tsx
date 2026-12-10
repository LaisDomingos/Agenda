import { cls } from '../../lib/utils'

export type CheckState = 'pending' | 'done' | 'missed'

interface CheckBoxProps {
  state: CheckState
  skipped?: boolean
  round?: boolean
  label: string
  onToggle: () => void
}

/**
 * Quadradinho (tarefa) ou bolinha (rotina) desenhados à mão.
 * Feito: visto verde traçado. Não feito: X vermelho. Pulada (rotina): tracinho.
 */
export function CheckBox({ state, skipped, round, label, onToggle }: CheckBoxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state === 'done' ? true : state === 'missed' ? 'mixed' : false}
      aria-label={label}
      className={cls('check', round && 'check--round', skipped && 'check--skipped', `check--${state}`)}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden>
        {round ? (
          <path className="check__box" d="M12 4.2c4.6-.2 7.9 3.3 7.7 7.9-.1 4.3-3.6 7.6-7.9 7.6-4.4.1-7.7-3.4-7.6-7.8.1-4.2 3.5-7.6 7.8-7.7z" />
        ) : (
          <path className="check__box" d="M4.6 5.1c4.9-.5 9.8-.4 14.7-.2.4 4.8.3 9.6 0 14.3-4.9.4-9.8.3-14.6.1-.3-4.8-.4-9.5-.1-14.2z" />
        )}
        {skipped ? (
          <path className="check__dash" d="M7.5 12.2c3-.3 6-.2 9 .1" pathLength={1} />
        ) : state === 'missed' ? (
          <g className="check__x" key="x">
            <path d="M7.4 7.3c3.1 3.2 6.2 6.4 9.3 9.6" pathLength={1} />
            <path d="M16.8 7.1c-3.2 3.1-6.3 6.3-9.5 9.7" pathLength={1} />
          </g>
        ) : (
          <path className="check__mark" d="M7.2 12.6l3.3 3.6 7.4-9.4" pathLength={1} />
        )}
      </svg>
    </button>
  )
}

/** Texto do rótulo da caixinha, conforme o próximo toque. */
export function checkLabel(state: CheckState, title: string) {
  if (state === 'pending') return `Marcar “${title}” como feita`
  if (state === 'done') return `Marcar “${title}” como não feita`
  return `Voltar “${title}” para a fazer`
}
