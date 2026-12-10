// Horário escrito junto com a tarefa, do jeito que se anota no papel:
// "14h dentista", "9h30 academia", "10:00 - call", "dentista às 15h",
// e também intervalos: "14h-15h reunião", "das 9h às 12h aula", "reunião 14h–15h30".
const T = String.raw`([01]?\d|2[0-3])\s*(?:h|:)\s*([0-5]\d)?\s*(?:hs?|hrs?)?`
const SEP = String.raw`\s*(?:-|–|—|a|às|as|até)\s*`

const LEADING = new RegExp(String.raw`^\s*(?:das?\s+)?${T}(?:${SEP}${T})?\s*[-–—,:]?\s+(\S.*)$`, 'i')
// no fim: "às 15h", "das 14h às 15h", "@15h" — ou um intervalo solto ("reunião 14h-15h")
// título não guloso: em "reunião das 14h às 15h" o horário começa no "das"
const TRAILING = new RegExp(String.raw`^(.*?\S)\s+(?:das?|às|as|@)\s*${T}(?:${SEP}${T})?\s*$`, 'i')
const TRAILING_RANGE = new RegExp(String.raw`^(.*?\S)\s+${T}${SEP}${T}\s*$`, 'i')
// "2h de estudo", "1h por dia": é duração, não horário
const DURATION = /^(de|por|e)\b/i

const hm = (h: string, m?: string) => `${h.padStart(2, '0')}:${(m ?? '00').padStart(2, '0')}`

export interface ParsedTask {
  title: string
  time: string | null
  endTime: string | null
}

export function parseTimeFromText(raw: string): ParsedTask {
  const text = raw.trim()
  const lead = text.match(LEADING)
  if (lead && !DURATION.test(lead[5])) {
    return { title: lead[5].trim(), time: hm(lead[1], lead[2]), endTime: lead[3] ? hm(lead[3], lead[4]) : null }
  }
  const trail = text.match(TRAILING) ?? text.match(TRAILING_RANGE)
  if (trail) {
    return { title: trail[1].trim(), time: hm(trail[2], trail[3]), endTime: trail[4] ? hm(trail[4], trail[5]) : null }
  }
  return { title: text, time: null, endTime: null }
}

/** '14:00' → '14h', '09:30' → '9h30' */
export function formatTime(t: string): string {
  const [h, m] = t.split(':')
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`
}

/** '14:00' + '15:30' → '14h–15h30'; sem fim → '14h' */
export function formatRange(start: string, end?: string | null): string {
  return end ? `${formatTime(start)}–${formatTime(end)}` : formatTime(start)
}

/** Leitura em voz alta: "às 14h" ou "das 14h às 15h30" */
export function spokenRange(start: string, end?: string | null): string {
  return end ? `das ${formatTime(start)} às ${formatTime(end)}` : `às ${formatTime(start)}`
}
