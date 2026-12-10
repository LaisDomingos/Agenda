/**
 * Contas do modo local (sem Supabase): ficam só neste aparelho.
 * A senha nunca é guardada: só um hash PBKDF2 com sal próprio de cada conta.
 * Serve para separar agendas de pessoas diferentes no mesmo aparelho, não substitui o login do servidor.
 */

export interface LocalAccount {
  id: string
  name: string
  email: string
  salt: string
  hash: string
  createdAt: number
}

const ACCOUNTS_KEY = 'agenda:contas'
/** dados da agenda de antes das contas (modo local sem cadastro) */
const LEGACY_DATA_KEY = 'agenda:local'
const ITERATIONS = 150_000

const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
export const normEmail = (e: string) => e.trim().toLowerCase()

async function hashPassword(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITERATIONS }, key, 256)
  return b64(bits)
}

export function listAccounts(): LocalAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY)
    return raw ? (JSON.parse(raw) as LocalAccount[]) : []
  } catch {
    return []
  }
}

const saveAccounts = (list: LocalAccount[]) => localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list))

export const findAccount = (id: string) => listAccounts().find((a) => a.id === id) ?? null

export async function createAccount(name: string, email: string, password: string): Promise<{ account?: LocalAccount; error?: string }> {
  const mail = normEmail(email)
  const list = listAccounts()
  if (list.some((a) => a.email === mail)) return { error: 'Esse e-mail já tem agenda neste aparelho. Tente entrar.' }
  const salt = crypto.getRandomValues(new Uint8Array(16))
  // a primeira conta do aparelho fica com a agenda que já estava aqui (de antes do cadastro)
  const adoptLegacy = list.length === 0 && localStorage.getItem(LEGACY_DATA_KEY) !== null
  const account: LocalAccount = {
    id: adoptLegacy ? 'local' : `local-${crypto.randomUUID()}`,
    name: name.trim(),
    email: mail,
    salt: b64(salt),
    hash: await hashPassword(password, salt),
    createdAt: Date.now(),
  }
  saveAccounts([...list, account])
  return { account }
}

export async function checkPassword(email: string, password: string): Promise<LocalAccount | null> {
  const acc = listAccounts().find((a) => a.email === normEmail(email))
  if (!acc) return null
  const hash = await hashPassword(password, unb64(acc.salt))
  return hash === acc.hash ? acc : null
}

export function renameAccount(id: string, name: string) {
  saveAccounts(listAccounts().map((a) => (a.id === id ? { ...a, name } : a)))
}
