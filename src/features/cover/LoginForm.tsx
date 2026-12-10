import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { cls } from '../../lib/utils'

type Mode = 'entrar' | 'link' | 'esqueci'

const SUBMIT: Record<Mode, string> = {
  entrar: 'Abrir a agenda',
  link: 'Mandar link de entrada',
  esqueci: 'Mandar link para nova senha',
}

/** Entrar: escrito na etiqueta da capa ("esta agenda pertence a…"). O cadastro abre a folha de dados pessoais. */
export function LoginForm({ onSignup }: { onSignup: () => void }) {
  const auth = useAuth()
  const [mode, setMode] = useState<Mode>('entrar')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  const switchTo = (m: Mode) => {
    setMode(m)
    setMsg(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    setMsg(null)
    const mail = email.trim()
    try {
      if (mode === 'entrar') {
        const err = await auth.signIn(mail, password)
        if (err) setMsg({ ok: false, text: err })
      } else if (mode === 'link') {
        const err = await auth.sendMagicLink(mail)
        setMsg(err ? { ok: false, text: err } : { ok: true, text: 'Pronto! Abra o link que chegou no seu e-mail.' })
      } else {
        const err = await auth.sendReset(mail)
        setMsg(err ? { ok: false, text: err } : { ok: true, text: 'Mandamos um link para você criar uma senha nova.' })
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="label-form" onSubmit={submit}>
      <p className="label-form__eyebrow">Esta agenda pertence a</p>
      <input
        className="label-form__field"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="e-mail"
        autoComplete="email"
        inputMode="email"
        required
      />
      {mode === 'entrar' && (
        <input
          className="label-form__field"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="senha"
          autoComplete="current-password"
          minLength={6}
          required
        />
      )}
      <button type="submit" className="btn btn--ink label-form__submit" disabled={busy}>
        {busy ? 'Um instante…' : SUBMIT[mode]}
      </button>
      {msg && <p className={cls('label-form__msg', msg.ok ? 'is-ok' : 'is-err')}>{msg.text}</p>}
      <div className="label-form__links">
        {mode === 'entrar' ? (
          <>
            <button type="button" className="label-form__new" onClick={onSignup}>
              agenda nova? cadastre-se
            </button>
            {auth.configured && (
              <>
                <button type="button" onClick={() => switchTo('link')}>
                  entrar por link
                </button>
                <button type="button" onClick={() => switchTo('esqueci')}>
                  esqueci a senha
                </button>
              </>
            )}
          </>
        ) : (
          <button type="button" onClick={() => switchTo('entrar')}>
            ← voltar para entrar com senha
          </button>
        )}
      </div>
      {!auth.configured && <p className="label-form__hint">Modo local: as contas ficam só neste aparelho.</p>}
    </form>
  )
}

/** Chegou pelo link de "esqueci a senha". */
export function NewPasswordForm() {
  const { updatePassword } = useAuth()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  return (
    <form
      className="label-form"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setErr(await updatePassword(password))
        setBusy(false)
      }}
    >
      <p className="label-form__eyebrow">Escolha uma senha nova</p>
      <input
        className="label-form__field"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="nova senha"
        autoComplete="new-password"
        minLength={6}
        required
        autoFocus
      />
      <button type="submit" className="btn btn--ink label-form__submit" disabled={busy}>
        {busy ? 'Salvando…' : 'Salvar e abrir'}
      </button>
      {err && <p className="label-form__msg is-err">{err}</p>}
    </form>
  )
}
