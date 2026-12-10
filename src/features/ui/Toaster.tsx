import { useEffect } from 'react'
import { dismissToast, useUi } from '../../store/ui'

export function Toaster() {
  const toast = useUi((s) => s.toast)

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => {
      if (useUi.getState().toast?.id === toast.id) dismissToast()
    }, 4500)
    return () => window.clearTimeout(t)
  }, [toast])

  if (!toast) return null
  return (
    <div className="toast" role="status" key={toast.id}>
      <span>{toast.text}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action?.run()
            dismissToast()
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  )
}
