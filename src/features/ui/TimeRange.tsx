import { formatTime } from '../../lib/time'

interface Props {
  start: string | null
  end: string | null
  onChange: (start: string | null, end: string | null) => void
}

/**
 * Horário opcional: nenhum, só o início, ou início e fim.
 * O fim só abre depois do início; apagar o início apaga o fim.
 */
export function TimeRange({ start, end, onChange }: Props) {
  const backwards = !!(start && end && end <= start)

  return (
    <div className="trange">
      <div className="trange__inputs">
        <label className="trange__part">
          <span className="trange__label">início</span>
          <input
            className="field__input field__input--time"
            type="time"
            value={start ?? ''}
            onChange={(e) => onChange(e.target.value || null, e.target.value ? end : null)}
            aria-label="Horário de início"
          />
        </label>
        <span className="trange__dash" aria-hidden>
          –
        </span>
        <label className={`trange__part${start ? '' : ' is-off'}`}>
          <span className="trange__label">fim</span>
          <input
            className="field__input field__input--time"
            type="time"
            value={end ?? ''}
            disabled={!start}
            min={start ?? undefined}
            onChange={(e) => onChange(start, e.target.value || null)}
            aria-label="Horário de fim (opcional)"
          />
        </label>
      </div>
      <div className="trange__foot">
        {start ? (
          <>
            {end && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange(start, null)}>
                sem fim
              </button>
            )}
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange(null, null)}>
              sem horário
            </button>
          </>
        ) : (
          <span className="hint">sem horário — preencha o início, e o fim se quiser</span>
        )}
        {backwards && <span className="hint hint--warn">o fim está antes do início ({formatTime(start!)})</span>}
      </div>
    </div>
  )
}
