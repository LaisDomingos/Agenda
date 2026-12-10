export const cls = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')

export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many)

/** UUID v4 (funciona também fora de https, onde crypto.randomUUID não existe). */
export function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function omit<T>(rec: Record<string, T>, key: string): Record<string, T> {
  const next = { ...rec }
  delete next[key]
  return next
}

/** O alvo do evento é um campo de texto (onde setas e arrastar não devem virar a página). */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  return !!target.closest('input, textarea, select, [contenteditable="true"], [data-noflip]')
}
