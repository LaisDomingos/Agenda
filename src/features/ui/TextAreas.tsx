import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react'
import { cls } from '../../lib/utils'

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & {
  value: string
  onChange: (value: string) => void
  /** cresce com o texto (senão ocupa o espaço que tiver e rola) */
  autoGrow?: boolean
  lined?: boolean
}

/** Campo de texto escrito nas linhas do caderno. */
export function PaperTextarea({ value, onChange, autoGrow, lined = true, className, ...rest }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !autoGrow) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [value, autoGrow])

  return (
    <textarea
      ref={ref}
      className={cls('paper-text', lined && 'lined', autoGrow && 'paper-text--grow', className)}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      {...rest}
    />
  )
}
