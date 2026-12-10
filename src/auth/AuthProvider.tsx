import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { checkPassword, createAccount, findAccount, renameAccount, type LocalAccount } from './localAccounts'

export interface AppUser {
  id: string
  email: string | null
  name: string
  /** modo local: sem Supabase configurado, dados só neste aparelho */
  local: boolean
}

type Status = 'loading' | 'signedOut' | 'signedIn'

interface AuthValue {
  status: Status
  user: AppUser | null
  configured: boolean
  /** chegou pelo link de "esqueci a senha": precisa definir uma nova */
  recovery: boolean
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (name: string, email: string, password: string) => Promise<{ error: string | null; needsConfirm: boolean }>
  sendMagicLink: (email: string) => Promise<string | null>
  sendReset: (email: string) => Promise<string | null>
  updatePassword: (password: string) => Promise<string | null>
  updateName: (name: string) => Promise<string | null>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)
const LOCAL_KEY = 'agenda:sessao-local'

function fromSupabase(u: User): AppUser {
  const meta = (u.user_metadata ?? {}) as { name?: unknown; full_name?: unknown }
  const raw =
    typeof meta.name === 'string' && meta.name.trim()
      ? meta.name
      : typeof meta.full_name === 'string'
        ? meta.full_name
        : ''
  return { id: u.id, email: u.email ?? null, name: raw.trim() || (u.email ?? 'você').split('@')[0], local: false }
}

const fromAccount = (a: LocalAccount): AppUser => ({ id: a.id, email: a.email, name: a.name || 'você', local: true })

/** Sessão do modo local: a conta deste aparelho que está aberta (ou a agenda antiga, só com nome). */
function readLocal(): AppUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as { accountId?: string; name?: string }
    if (v.accountId) {
      const acc = findAccount(v.accountId)
      return acc ? fromAccount(acc) : null
    }
    return { id: 'local', email: null, name: v.name?.trim() || 'você', local: true }
  } catch {
    return null
  }
}

const LOCAL_NO_MAIL = 'No modo local não há envio de e-mail: a conta fica só neste aparelho. Entre com e-mail e senha.'

/** Mensagens do Supabase em português. */
function translate(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou senha não conferem.'
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada).'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Esse e-mail já tem conta. Tente entrar.'
  if (m.includes('password should be at least') || m.includes('weak password')) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (m.includes('rate limit') || m.includes('security purposes')) return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.'
  if (m.includes('invalid email') || m.includes('unable to validate email')) return 'Esse e-mail não parece válido.'
  if (m.includes('same password') || m.includes('different from the old')) return 'A nova senha precisa ser diferente da anterior.'
  if (m.includes('signups not allowed') || m.includes('signup is disabled')) return 'Novas contas estão desativadas neste projeto.'
  if (m.includes('failed to fetch') || m.includes('network')) return 'Sem conexão com o servidor. Confira sua internet.'
  return `Não deu certo: ${message}`
}

const NOT_CONFIGURED = 'Supabase não configurado.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading')
  const [user, setUser] = useState<AppUser | null>(null)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) {
      const u = readLocal()
      setUser(u)
      setStatus(u ? 'signedIn' : 'signedOut')
      return
    }
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      const u = data.session?.user
      setUser(u ? fromSupabase(u) : null)
      setStatus(u ? 'signedIn' : 'signedOut')
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      const u = session?.user
      setUser((prev) => {
        if (!u) return null
        const next = fromSupabase(u)
        return prev && prev.id === next.id && prev.name === next.name && prev.email === next.email ? prev : next
      })
      setStatus(u ? 'signedIn' : 'signedOut')
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      status,
      user,
      configured: !!supabase,
      recovery,

      async signIn(email, password) {
        if (!supabase) {
          const acc = await checkPassword(email, password)
          if (!acc) return 'E-mail ou senha não conferem.'
          localStorage.setItem(LOCAL_KEY, JSON.stringify({ accountId: acc.id }))
          setUser(fromAccount(acc))
          setStatus('signedIn')
          return null
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        return error ? translate(error.message) : null
      },

      async signUp(name, email, password) {
        if (!supabase) {
          const { account, error } = await createAccount(name, email, password)
          if (!account) return { error: error ?? 'Não deu certo.', needsConfirm: false }
          localStorage.setItem(LOCAL_KEY, JSON.stringify({ accountId: account.id }))
          setUser(fromAccount(account))
          setStatus('signedIn')
          return { error: null, needsConfirm: false }
        }
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name }, emailRedirectTo: window.location.origin },
        })
        if (error) return { error: translate(error.message), needsConfirm: false }
        return { error: null, needsConfirm: !data.session }
      },

      async sendMagicLink(email) {
        if (!supabase) return LOCAL_NO_MAIL
        const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } })
        return error ? translate(error.message) : null
      },

      async sendReset(email) {
        if (!supabase) return LOCAL_NO_MAIL
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
        return error ? translate(error.message) : null
      },

      async updatePassword(password) {
        if (!supabase) return NOT_CONFIGURED
        const { error } = await supabase.auth.updateUser({ password })
        if (error) return translate(error.message)
        setRecovery(false)
        return null
      },

      async updateName(name) {
        const clean = name.trim()
        if (!clean) return 'Escreva um nome.'
        if (!supabase) {
          // conta deste aparelho: troca na conta; agenda antiga (só nome): troca na sessão
          if (user && findAccount(user.id)) renameAccount(user.id, clean)
          else localStorage.setItem(LOCAL_KEY, JSON.stringify({ name: clean }))
          setUser((u) => (u ? { ...u, name: clean } : u))
          return null
        }
        const { error } = await supabase.auth.updateUser({ data: { name: clean } })
        return error ? translate(error.message) : null
      },

      async signOut() {
        if (supabase) {
          await supabase.auth.signOut()
          return
        }
        localStorage.removeItem(LOCAL_KEY)
        setUser(null)
        setStatus('signedOut')
      },
    }),
    [status, user, recovery],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth precisa estar dentro do AuthProvider')
  return ctx
}
