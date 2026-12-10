import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cls } from '../../lib/utils'

interface SheetProps {
  open: boolean
  onClose: () => void
  label: string
  children: ReactNode
  className?: string
}

/** Folha que sobe de baixo no celular e vira um cartão de papel no computador. */
export function Sheet({ open, onClose, label, children, className }: SheetProps) {
  const [closing, setClosing] = useState(false)
  const wasOpen = useRef(open)
  const panelRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (open) {
      setClosing(false)
      if (!wasOpen.current) returnFocus.current = document.activeElement as HTMLElement | null
      wasOpen.current = true
      return
    }
    if (!wasOpen.current) return
    wasOpen.current = false
    setClosing(true)
    const t = window.setTimeout(() => {
      setClosing(false)
      returnFocus.current?.focus?.({ preventScroll: true })
    }, 220)
    return () => window.clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open && !closing) return null

  return createPortal(
    <div className={cls('sheet', closing && 'is-closing')}>
      <div className="sheet__backdrop" onClick={onClose} aria-hidden />
      <div
        ref={panelRef}
        className={cls('sheet__panel', className)}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        inert={closing || undefined}
      >
        <div className="sheet__tape" aria-hidden />
        <button type="button" className="sheet__close" onClick={onClose} aria-label="Fechar">
          <X size={20} />
        </button>
        <div className="sheet__body">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
