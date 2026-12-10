import { useState, type FormEvent } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { cls } from '../../lib/utils'

/**
 * Cadastro: a primeira folha da agenda, a de "dados pessoais".
 * Aparece quando a capa se abre em "agenda nova".
 */
export function IdPage({ onBack }: { onBack: () => void }) {
  const auth = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const year = new Date().getFullYear()
  const mismatch = again.length > 0 && again !== password

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    if (password !== again) {
      setMsg({ ok: false, text: 'As duas senhas não são iguais.' })
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      const { error, needsConfirm } = await auth.signUp(name.trim(), email.trim(), password)
      if (error) setMsg({ ok: false, text: error })
      else if (needsConfirm) setMsg({ ok: true, text: 'Agenda criada! Confirme pelo link que mandamos no seu e-mail e depois entre.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="idpage" onSubmit={submit}>
      <header className="idpage__head">
        <p className="idpage__eyebrow">agenda {year}</p>
        <h1 className="idpage__title">Dados pessoais</h1>
      </header>

      <label className="idline">
        <span className="idline__label">Nome</span>
        <input className="idline__input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required maxLength={60} autoFocus />
      </label>
      <label className="idline">
        <span className="idline__label">E-mail</span>
        <input className="idline__input" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
      </label>
      <div className="idpage__pair">
        <label className="idline">
          <span className="idline__label">Senha</span>
          <input
            className="idline__input idline__input--secret"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>
        <label className={cls('idline', mismatch && 'is-bad')}>
          <span className="idline__label">Repita a senha</span>
          <input
            className="idline__input idline__input--secret"
            type="password"
            value={again}
            onChange={(e) => setAgain(e.target.value)}
            autoComplete="new-password"
            minLength={6}
            required
            aria-invalid={mismatch}
          />
        </label>
      </div>
      <p className="idpage__small">{mismatch ? 'as senhas ainda não estão iguais' : 'pelo menos 6 letras ou números'}</p>

      <div className="idpage__sign">
        <span className="idpage__signature" aria-hidden>
          {name.trim() || ' '}
        </span>
        <span className="idpage__signline">assinatura</span>
      </div>

      <p className="idpage__lost">
        Em caso de perda, favor devolver a <b>{name.trim() || '______'}</b>
        {email.trim() && <> · {email.trim()}</>}
      </p>

      <button type="submit" className="btn btn--ink idpage__submit" disabled={busy || mismatch}>
        {busy ? 'Um instante…' : 'Começar minha agenda'}
      </button>
      {msg && <p className={cls('label-form__msg', msg.ok ? 'is-ok' : 'is-err')}>{msg.text}</p>}
      {!auth.configured && <p className="label-form__hint">Modo local: a conta e a agenda ficam só neste aparelho.</p>}

      <button type="button" className="idpage__back" onClick={onBack}>
        ← já tenho agenda, quero entrar
      </button>
    </form>
  )
}
