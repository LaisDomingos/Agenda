/**
 * Sincronização da agenda com o Supabase.
 *
 * O store local (zustand + localStorage) continua sendo a fonte da tela, para funcionar offline.
 * Este módulo observa as mudanças do store, guarda numa fila (persistida) e sobe para o banco;
 * na outra direção, busca o que mudou desde a última vez e aplica no store.
 *
 * Conflitos: vence a versão mais nova (updated_at). O banco também ignora versões antigas
 * (trigger agenda_sync_guard), então um aparelho que ficou offline não desfaz mudanças mais novas.
 * Apagar é mandar a linha com deleted = true.
 */
import { create } from 'zustand'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { omit } from '../lib/utils'
import { rememberCover, useAgenda, type AgendaData } from '../store/agenda'
import {
  CONFLICT,
  TABLES,
  entryToRow,
  goalToRow,
  routineToRow,
  rowKey,
  rowToEntry,
  rowToGoal,
  rowToMeta,
  rowToRoutine,
  rowToSettings,
  rowToTask,
  stateToRow,
  taskToRow,
  weekNoteToRow,
  type Row,
  type Table,
} from './rows'

// ---------------------------------------------------------------- estado visível

export type SyncPhase = 'off' | 'syncing' | 'ok' | 'offline' | 'error'

export const useSyncStatus = create<{ phase: SyncPhase; lastSync: number | null; pending: number }>(() => ({
  phase: 'off',
  lastSync: null,
  pending: 0,
}))

// ---------------------------------------------------------------- estado guardado

interface Pending {
  table: Table
  row: Row
}

interface SyncState {
  /** synced_at mais recente já buscado, por tabela */
  cursors: Partial<Record<Table, string>>
  /** mudanças locais que ainda não subiram; chave `${tabela}:${chave}` */
  queue: Record<string, Pending>
  /** versão (updated_at) que este aparelho já tem de cada linha */
  stamps: Record<string, number>
  /** já juntou, uma vez, o que estava neste aparelho com o que está no banco */
  merged?: boolean
}

const storageKey = (userId: string) => `agenda-sync:${userId}`
const qkey = (table: Table, key: string) => `${table}:${key}`

function load(userId: string): SyncState | null {
  try {
    const raw = localStorage.getItem(storageKey(userId))
    return raw ? (JSON.parse(raw) as SyncState) : null
  } catch {
    return null
  }
}

// ---------------------------------------------------------------- sessão

const PULL_OVERLAP_MS = 10_000
const PAGE = 1000
const PUSH_DEBOUNCE_MS = 1200
const PULL_EVERY_MS = 5 * 60_000

interface Session {
  userId: string
  state: SyncState
  /** primeira vez deste usuário neste aparelho: junta o que já estava aqui com o que está no banco */
  firstRun: boolean
  applying: boolean
  stopped: boolean
  busy: Promise<void> | null
  again: boolean
  pushTimer: number | null
  pullTimer: number | null
  retryMs: number
  channel: RealtimeChannel | null
  cleanup: Array<() => void>
}

let session: Session | null = null

function save(s: Session) {
  localStorage.setItem(storageKey(s.userId), JSON.stringify(s.state))
  useSyncStatus.setState({ pending: Object.keys(s.state.queue).length })
}

/** Próxima versão de uma linha: o relógio, mas sempre acima da última conhecida. */
const nextVersion = (s: Session, q: string) => Math.max(Date.now(), (s.state.stamps[q] ?? 0) + 1)

function enqueue(s: Session, table: Table, key: string, build: (v: number) => Row) {
  const q = qkey(table, key)
  const v = nextVersion(s, q)
  s.state.stamps[q] = v
  s.state.queue[q] = { table, row: build(v) }
}

// ---------------------------------------------------------------- local → fila

/** Compara dois estados do store e põe na fila o que mudou. */
function diff(s: Session, prev: AgendaData, next: AgendaData) {
  const u = s.userId
  let changed = false

  const records = <T>(
    table: Table,
    a: Record<string, T>,
    b: Record<string, T>,
    toRow: (key: string, x: T, v: number, deleted: boolean) => Row,
  ) => {
    if (a === b) return
    for (const k in b) {
      if (a[k] !== b[k]) {
        enqueue(s, table, k, (v) => toRow(k, b[k], v, false))
        changed = true
      }
    }
    for (const k in a) {
      if (!(k in b)) {
        enqueue(s, table, k, (v) => toRow(k, a[k], v, true))
        changed = true
      }
    }
  }

  records('routines', prev.routines, next.routines, (_, x, v, d) => routineToRow(x, u, v, d))
  records('routine_entries', prev.entries, next.entries, (k, x, v, d) => entryToRow(k, x, u, v, d))
  records('tasks', prev.tasks, next.tasks, (_, x, v, d) => taskToRow(x, u, v, d))
  records('goals', prev.goals, next.goals, (_, x, v, d) => goalToRow(x, u, v, d))

  if (prev.weekNotes !== next.weekNotes) {
    for (const w of new Set([...Object.keys(prev.weekNotes), ...Object.keys(next.weekNotes)])) {
      const text = next.weekNotes[w] ?? ''
      if ((prev.weekNotes[w] ?? '') !== text) {
        enqueue(s, 'week_notes', w, (v) => weekNoteToRow(w, text, u, v))
        changed = true
      }
    }
  }
  if (prev.settings !== next.settings) {
    enqueue(s, 'user_state', 'settings', (v) => stateToRow('settings', next.settings, u, v))
    changed = true
  }
  if (prev.meta !== next.meta) {
    enqueue(s, 'user_state', 'meta', (v) => stateToRow('meta', next.meta, u, v))
    changed = true
  }

  if (changed) {
    save(s)
    schedulePush(s)
  }
}

/** Primeira vez neste aparelho: tudo o que já está aqui entra na fila com a versão que tem.
 *  Na busca, o que o banco tiver de mais novo vence; o resto sobe. */
function enqueueEverything(s: Session) {
  const d = useAgenda.getState()
  const u = s.userId
  const put = (table: Table, key: string, row: Row) => {
    const q = qkey(table, key)
    s.state.stamps[q] = row.updated_at
    s.state.queue[q] = { table, row }
  }
  for (const [k, x] of Object.entries(d.routines)) put('routines', k, routineToRow(x, u, x.updatedAt))
  for (const [k, x] of Object.entries(d.entries)) put('routine_entries', k, entryToRow(k, x, u, x.updatedAt))
  for (const [k, x] of Object.entries(d.tasks)) put('tasks', k, taskToRow(x, u, x.updatedAt))
  for (const [k, x] of Object.entries(d.goals)) put('goals', k, goalToRow(x, u, x.updatedAt))
  // sem data de mudança guardada: valem só se o banco não tiver nada
  for (const [w, text] of Object.entries(d.weekNotes)) if (text) put('week_notes', w, weekNoteToRow(w, text, u, 0))
  put('user_state', 'settings', stateToRow('settings', d.settings, u, 0))
  put('user_state', 'meta', stateToRow('meta', d.meta, u, 0))
  save(s)
}

// ---------------------------------------------------------------- banco → local

/** Aplica no store as linhas que vieram do banco (as mais novas que a versão daqui). */
function apply(s: Session, table: Table, rows: Row[]) {
  const d = useAgenda.getState()
  const patch: Partial<AgendaData> = {}
  let tasks = d.tasks
  let routines = d.routines
  let entries = d.entries
  let goals = d.goals
  let weekNotes = d.weekNotes
  let queueChanged = false

  for (const r of rows) {
    const key = rowKey(table, r)
    const q = qkey(table, key)
    const v = Number(r.updated_at)
    const pending = s.state.queue[q]
    if (pending) {
      // a mudança daqui é mais nova (ou igual): ela sobe e vence
      if (pending.row.updated_at >= v) continue
      delete s.state.queue[q]
      queueChanged = true
    } else if ((s.state.stamps[q] ?? -1) >= v) {
      continue // já temos essa versão
    }
    s.state.stamps[q] = v
    queueChanged = true

    switch (table) {
      case 'tasks':
        tasks = r.deleted ? omit(tasks, key) : { ...tasks, [key]: rowToTask(r) }
        patch.tasks = tasks
        break
      case 'routines':
        routines = r.deleted ? omit(routines, key) : { ...routines, [key]: rowToRoutine(r) }
        patch.routines = routines
        break
      case 'routine_entries':
        entries = r.deleted ? omit(entries, key) : { ...entries, [key]: rowToEntry(r) }
        patch.entries = entries
        break
      case 'goals':
        goals = r.deleted ? omit(goals, key) : { ...goals, [key]: rowToGoal(r) }
        patch.goals = goals
        break
      case 'week_notes':
        weekNotes = { ...weekNotes, [key]: (r.text as string) ?? '' }
        patch.weekNotes = weekNotes
        break
      case 'user_state':
        if (key === 'settings') {
          patch.settings = rowToSettings(r)
          rememberCover(patch.settings.cover)
        } else if (key === 'meta') {
          patch.meta = rowToMeta(r)
        }
        break
    }
  }

  if (Object.keys(patch).length) {
    s.applying = true
    try {
      useAgenda.setState(patch)
    } finally {
      s.applying = false
    }
  }
  if (queueChanged) save(s)
}

async function pullTable(s: Session, table: Table) {
  if (!supabase) return
  const cursor = s.state.cursors[table]
  const since = cursor ? new Date(new Date(cursor).getTime() - PULL_OVERLAP_MS).toISOString() : null
  let newest = cursor ?? null
  for (let from = 0; ; from += PAGE) {
    let query = supabase.from(table).select('*').eq('user_id', s.userId)
    if (since) query = query.gt('synced_at', since)
    const { data, error } = await query.order('synced_at', { ascending: true }).range(from, from + PAGE - 1)
    if (error) throw error
    const rows = (data ?? []) as Row[]
    if (s.stopped) return
    apply(s, table, rows)
    for (const r of rows) {
      const at = r.synced_at as string
      if (!newest || new Date(at).getTime() > new Date(newest).getTime()) newest = at
    }
    if (rows.length < PAGE) break
  }
  if (newest) s.state.cursors[table] = newest
}

// ---------------------------------------------------------------- fila → banco

const isNetworkError = (e: unknown) => {
  const msg = String((e as { message?: unknown })?.message ?? e).toLowerCase()
  return msg.includes('fetch') || msg.includes('network') || msg.includes('load failed') || !navigator.onLine
}

async function pushTable(s: Session, table: Table) {
  if (!supabase) return
  const items = Object.entries(s.state.queue).filter(([, p]) => p.table === table)
  if (!items.length) return

  const upsert = (rows: Row[]) => supabase!.from(table).upsert(rows, { onConflict: CONFLICT[table] })
  const done = (batch: Array<[string, Pending]>) => {
    for (const [q, p] of batch) if (s.state.queue[q] === p) delete s.state.queue[q]
  }

  for (let i = 0; i < items.length; i += 500) {
    const batch = items.slice(i, i + 500)
    const { error } = await upsert(batch.map(([, p]) => p.row))
    if (!error) {
      done(batch)
      continue
    }
    if (isNetworkError(error) || error.code === 'PGRST301' || /jwt/i.test(error.message)) throw error
    // alguma linha foi recusada pelo banco: sobe uma a uma para não travar as outras
    for (const item of batch) {
      const { error: one } = await upsert([item[1].row])
      if (!one) done([item])
      else if (isNetworkError(one)) throw one
      else {
        console.warn('[sync] linha recusada pelo banco, descartada da fila', table, item[1].row, one)
        done([item])
      }
    }
  }
}

// ---------------------------------------------------------------- ciclo

/** Sobe a fila e busca o que mudou. Se já estiver rodando, roda de novo no fim. */
function run(s: Session): Promise<void> {
  if (s.busy) {
    s.again = true
    return s.busy
  }
  s.busy = (async () => {
    do {
      s.again = false
      if (s.stopped) return
      if (!navigator.onLine) {
        useSyncStatus.setState({ phase: 'offline' })
        return
      }
      useSyncStatus.setState({ phase: 'syncing' })
      try {
        if (s.firstRun) {
          // primeiro busca (o mais novo do banco vence a fila), depois sobe o que sobrou
          for (const t of TABLES) await pullTable(s, t)
          s.firstRun = false
          s.state.merged = true
          save(s)
        }
        for (const t of TABLES) await pushTable(s, t)
        save(s)
        for (const t of TABLES) await pullTable(s, t)
        save(s)
        s.retryMs = 0
        useSyncStatus.setState({ phase: 'ok', lastSync: Date.now() })
      } catch (e) {
        if (s.stopped) return
        save(s)
        const offline = isNetworkError(e)
        useSyncStatus.setState({ phase: offline ? 'offline' : 'error' })
        if (!offline) console.warn('[sync] falhou', e)
        s.retryMs = Math.min(Math.max(s.retryMs * 2, 5_000), 5 * 60_000)
        window.setTimeout(() => !s.stopped && void run(s), s.retryMs)
        return
      }
    } while (s.again && !s.stopped)
  })().finally(() => {
    s.busy = null
  })
  return s.busy
}

function schedulePush(s: Session) {
  if (s.pushTimer) window.clearTimeout(s.pushTimer)
  s.pushTimer = window.setTimeout(() => {
    s.pushTimer = null
    void run(s)
  }, PUSH_DEBOUNCE_MS)
}

function schedulePull(s: Session, ms = 400) {
  if (s.pullTimer) window.clearTimeout(s.pullTimer)
  s.pullTimer = window.setTimeout(() => {
    s.pullTimer = null
    void run(s)
  }, ms)
}

// ---------------------------------------------------------------- liga e desliga

/** Liga a sincronização para quem entrou (chamar depois de carregar a agenda da pessoa). */
export function startSync(userId: string) {
  if (!supabase) return
  if (session?.userId === userId && !session.stopped) return
  stopSync()

  const stored = load(userId)
  const s: Session = {
    userId,
    state: stored ?? { cursors: {}, queue: {}, stamps: {} },
    firstRun: !stored?.merged,
    applying: false,
    stopped: false,
    busy: null,
    again: false,
    pushTimer: null,
    pullTimer: null,
    retryMs: 0,
    channel: null,
    cleanup: [],
  }
  session = s
  if (s.firstRun) enqueueEverything(s)

  s.cleanup.push(
    useAgenda.subscribe((next, prev) => {
      if (!s.applying && !s.stopped) diff(s, prev, next)
    }),
  )

  const onOnline = () => void run(s)
  const onVisible = () => {
    if (document.visibilityState === 'visible') schedulePull(s, 0)
    else if (Object.keys(s.state.queue).length) void run(s) // saindo da tela: sobe já
  }
  window.addEventListener('online', onOnline)
  document.addEventListener('visibilitychange', onVisible)
  const every = window.setInterval(() => schedulePull(s, 0), PULL_EVERY_MS)
  s.cleanup.push(() => {
    window.removeEventListener('online', onOnline)
    document.removeEventListener('visibilitychange', onVisible)
    window.clearInterval(every)
  })

  // outro aparelho mudou algo: busca de novo
  const channel = supabase.channel(`agenda:${userId}`)
  for (const table of TABLES) {
    channel.on('postgres_changes', { event: '*', schema: 'public', table, filter: `user_id=eq.${userId}` }, () =>
      schedulePull(s),
    )
  }
  channel.subscribe()
  s.channel = channel

  useSyncStatus.setState({ phase: 'syncing', pending: Object.keys(s.state.queue).length })
  void run(s)
}

export function stopSync() {
  const s = session
  if (!s) return
  s.stopped = true
  s.cleanup.forEach((f) => f())
  if (s.pushTimer) window.clearTimeout(s.pushTimer)
  if (s.pullTimer) window.clearTimeout(s.pullTimer)
  if (s.channel) void supabase?.removeChannel(s.channel)
  save(s)
  session = null
  useSyncStatus.setState({ phase: 'off', pending: 0 })
}

/** Sincroniza agora (botão em Ajustes). */
export function syncNow() {
  if (session) return run(session)
  return Promise.resolve()
}
