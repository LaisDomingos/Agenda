import { useRef, useState } from 'react'
import { Bell, BellOff, Download, LogOut, RefreshCw, Smartphone, Upload } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { cls } from '../../lib/utils'
import { askNotificationPermission, notificationPermission, notify, type PermissionState } from '../../lib/notify'
import { isIOS, isStandalone, promptInstall, useInstallState } from '../../lib/pwa'
import { todayKey } from '../../lib/dates'
import { useAgenda } from '../../store/agenda'
import {
  ART_THEMES,
  COVER_COLORS,
  COVER_INFO,
  coverClasses,
  PAPER_STYLES,
  PAPER_TONES,
  type ArtTheme,
  type CoverColor,
  type PaperStyle,
  type PaperTone,
  type SpreadView,
} from '../../store/types'
import { Flourish, PageArt } from '../art/Art'
import { toast } from '../../store/ui'
import { syncNow, useSyncStatus, type SyncPhase } from '../../sync/sync'

const SYNC_TEXT: Record<SyncPhase, string> = {
  off: '',
  syncing: 'Sincronizando…',
  ok: 'Sincronizado com seus outros aparelhos.',
  offline: 'Sem internet: as mudanças ficam guardadas aqui e sobem quando a conexão voltar.',
  error: 'Não deu para sincronizar agora. A agenda tenta de novo sozinha.',
}

/** Estado da sincronização com o Supabase. */
function SyncLine() {
  const { phase, pending } = useSyncStatus()
  if (phase === 'off') return null
  const waiting = pending > 0 && phase !== 'syncing' ? ` (${pending} ${pending === 1 ? 'mudança esperando' : 'mudanças esperando'})` : ''
  return (
    <p className="hint">
      {SYNC_TEXT[phase]}
      {waiting}{' '}
      {phase !== 'syncing' && (
        <button type="button" className="btn btn--sm btn--ghost" onClick={() => void syncNow()}>
          <RefreshCw size={13} aria-hidden /> Sincronizar
        </button>
      )}
    </p>
  )
}

const ART_NAMES: Record<ArtTheme, string> = { botanico: 'Botânico', celeste: 'Céu', cafe: 'Café', nenhum: 'Sem desenhos' }
const TONE_NAMES: Record<PaperTone, string> = { marfim: 'Marfim', branco: 'Branco', polen: 'Pólen' }

/** Capinha em miniatura, com o material, o dourado e o elástico. */
function MiniCover({ c, on, onPick }: { c: CoverColor; on: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      className={cls('minicover', coverClasses(c), on && 'is-on')}
      aria-pressed={on}
      aria-label={`Capa ${COVER_INFO[c].name}`}
      title={COVER_INFO[c].name}
      onClick={onPick}
    >
      <span className="minicover__book">
        <span className="skin" aria-hidden />
        <span className="minicover__year foil">{new Date().getFullYear()}</span>
        <Flourish className="cover__orn minicover__orn" />
        <span className="cover__corner cover__corner--t" aria-hidden />
        <span className="cover__corner cover__corner--b" aria-hidden />
        <span className="minicover__band" aria-hidden />
      </span>
      <span className="minicover__name">{COVER_INFO[c].name}</span>
    </button>
  )
}
const PAPER_NAMES: Record<PaperStyle, string> = { pautado: 'Pautado', pontilhado: 'Pontilhado', quadriculado: 'Quadriculado' }

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <span className="switch__knob" />
    </button>
  )
}

export function SettingsAlertsPage() {
  const settings = useAgenda((s) => s.settings)
  const update = useAgenda((s) => s.updateSettings)

  return (
    <div className="sheetpage">
      <header className="sheetpage__head">
        <h2 className="sheetpage__title">Alertas</h2>
        <p className="sheetpage__lead">Os lembrinhos que a agenda cola na página.</p>
      </header>

      <div className="setting">
        <div className="setting__text">
          <h3>Revisão do dia</h3>
          <p>No fim do dia, um aviso com o que ainda falta: feito, não feito, passa para amanhã ou deixa.</p>
        </div>
        <Switch checked={settings.dailyReview} onChange={(v) => update({ dailyReview: v })} label="Revisão do dia" />
      </div>
      {settings.dailyReview && (
        <label className="setting__time">
          avisar às
          <input type="time" className="field__input field__input--time" value={settings.dailyReviewTime} onChange={(e) => e.target.value && update({ dailyReviewTime: e.target.value })} />
        </label>
      )}

      <div className="setting">
        <div className="setting__text">
          <h3>Domingo de planejar</h3>
          <p>Todo domingo, um lembrete para organizar a semana que vem.</p>
        </div>
        <Switch checked={settings.sundayReminder} onChange={(v) => update({ sundayReminder: v })} label="Lembrete de domingo" />
      </div>
      {settings.sundayReminder && (
        <label className="setting__time">
          avisar às
          <input
            type="time"
            className="field__input field__input--time"
            value={settings.sundayReminderTime}
            onChange={(e) => e.target.value && update({ sundayReminderTime: e.target.value })}
          />
        </label>
      )}

      <div className="setting">
        <div className="setting__text">
          <h3>Metas do ano</h3>
          <p>Em janeiro, um lembrete para anotar as metas do ano e fechar as do ano anterior.</p>
        </div>
        <Switch checked={settings.yearGoals} onChange={(v) => update({ yearGoals: v })} label="Lembrete das metas do ano" />
      </div>

      <NotificationBlock />
    </div>
  )
}

function NotificationBlock() {
  const [perm, setPerm] = useState<PermissionState>(notificationPermission)
  const iosBrowser = isIOS() && !isStandalone()

  return (
    <div className="note-block">
      <h3>
        {perm === 'granted' ? <Bell size={16} aria-hidden /> : <BellOff size={16} aria-hidden />} Notificações do celular/computador
      </h3>
      {perm === 'default' && (
        <>
          <p>Além do bilhete na página, a agenda pode mandar a notificação do sistema.</p>
          <button type="button" className="btn btn--ink btn--sm" onClick={async () => setPerm(await askNotificationPermission())}>
            Permitir notificações
          </button>
        </>
      )}
      {perm === 'granted' && (
        <>
          <p>Permitidas.</p>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => notify('Agenda', 'É assim que chega o aviso da revisão do dia.', { tag: 'teste' })}
          >
            Mandar um teste
          </button>
        </>
      )}
      {perm === 'denied' && <p>Bloqueadas. Para receber, libere as notificações deste site nas configurações do navegador.</p>}
      {perm === 'unsupported' && (
        <p>{iosBrowser ? 'No iPhone, primeiro adicione a agenda à Tela de Início (veja em Caderno → Instalar).' : 'Este navegador não mostra notificações.'}</p>
      )}
      <p className="hint">
        Por enquanto os avisos chegam com a agenda aberta (ou assim que você abrir). Avisos com o app fechado chegam quando o backend estiver ligado.
      </p>
    </div>
  )
}

const SPREAD_VIEWS: { id: SpreadView; label: string }[] = [
  { id: 'semana', label: 'Semana inteira' },
  { id: 'dias', label: 'Um dia por folha' },
]

export function SettingsBookPage() {
  const settings = useAgenda((s) => s.settings)
  const update = useAgenda((s) => s.updateSettings)

  return (
    <div className="sheetpage">
      <header className="sheetpage__head">
        <h2 className="sheetpage__title">Caderno</h2>
      </header>

      <fieldset className="field">
        <legend className="field__label">Capa · {COVER_INFO[settings.cover]?.name}</legend>
        <div className="minicovers">
          {COVER_COLORS.map((c) => (
            <MiniCover key={c} c={c} on={settings.cover === c} onPick={() => update({ cover: c })} />
          ))}
        </div>
        <div className="chips">
          <button type="button" className={cls('chip', settings.coverMark === 'gravado' && 'is-on')} aria-pressed={settings.coverMark === 'gravado'} onClick={() => update({ coverMark: 'gravado' })}>
            Nome gravado em dourado
          </button>
          <button type="button" className={cls('chip', settings.coverMark === 'etiqueta' && 'is-on')} aria-pressed={settings.coverMark === 'etiqueta'} onClick={() => update({ coverMark: 'etiqueta' })}>
            Etiqueta colada
          </button>
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="field__label">Desenhos nas páginas</legend>
        <div className="art-opts">
          {ART_THEMES.map((t) => (
            <button key={t} type="button" className={cls('art-opt', settings.art === t && 'is-on')} aria-pressed={settings.art === t} onClick={() => update({ art: t })}>
              {t === 'nenhum' ? <span className="art-opt__none">—</span> : <PageArt theme={t} seed={0} />}
              {ART_NAMES[t]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="setting">
        <div className="setting__text">
          <h3>Frases</h3>
          <p>Uma frase por dia na página do dia e uma por semana.</p>
        </div>
        <Switch checked={settings.quotes ?? true} onChange={(v) => update({ quotes: v })} label="Frases nas páginas" />
      </div>

      <fieldset className="field">
        <legend className="field__label">Papel</legend>
        <div className="papers">
          {PAPER_STYLES.map((p) => (
            <button
              key={p}
              type="button"
              className={cls('paper-opt', `papel--${p}`, settings.paper === p && 'is-on')}
              aria-pressed={settings.paper === p}
              onClick={() => update({ paper: p })}
            >
              <span className="paper-opt__sample lined" aria-hidden />
              {PAPER_NAMES[p]}
            </button>
          ))}
        </div>
        <div className="chips">
          {PAPER_TONES.map((t) => (
            <button key={t} type="button" className={cls('chip', 'tone-chip', `tom--${t}`, settings.paperTone === t && 'is-on')} aria-pressed={settings.paperTone === t} onClick={() => update({ paperTone: t })}>
              <span className="tone-chip__dot" aria-hidden /> {TONE_NAMES[t]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="setting">
        <div className="setting__text">
          <h3>Bordas douradas</h3>
          <p>A lateral das folhas pintada de dourado, como nas agendas de presente.</p>
        </div>
        <Switch checked={settings.gilded ?? true} onChange={(v) => update({ gilded: v })} label="Bordas das folhas douradas" />
      </div>

      <fieldset className="field">
        <legend className="field__label">Livro aberto (computador e tablet deitado)</legend>
        <div className="chips">
          {SPREAD_VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={cls('chip', settings.spreadView === v.id && 'is-on')}
              aria-pressed={settings.spreadView === v.id}
              onClick={() => update({ spreadView: v.id })}
            >
              {v.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="setting">
        <div className="setting__text">
          <h3>Abrir direto</h3>
          <p>Pular a capa e cair direto na semana.</p>
        </div>
        <Switch checked={settings.skipCover} onChange={(v) => update({ skipCover: v })} label="Abrir direto, sem a capa" />
      </div>

      <InstallBlock />
      <AccountBlock />
    </div>
  )
}

function InstallBlock() {
  const state = useInstallState()
  if (state === 'installed' || state === 'unavailable') return null
  return (
    <div className="note-block">
      <h3>
        <Smartphone size={16} aria-hidden /> Instalar
      </h3>
      {state === 'prompt' ? (
        <>
          <p>Coloque a agenda na tela inicial: abre como app e funciona sem internet.</p>
          <button type="button" className="btn btn--ink btn--sm" onClick={() => void promptInstall()}>
            Instalar a agenda
          </button>
        </>
      ) : (
        <p>
          No Safari, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.
        </p>
      )}
    </div>
  )
}

function AccountBlock() {
  const { user, signOut, updateName } = useAuth()
  const [name, setName] = useState(user?.name ?? '')
  const fileRef = useRef<HTMLInputElement>(null)
  if (!user) return null

  const exportData = () => {
    const s = useAgenda.getState()
    const payload = {
      app: 'agenda',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: { tasks: s.tasks, routines: s.routines, entries: s.entries, weekNotes: s.weekNotes, goals: s.goals, settings: s.settings, meta: s.meta },
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `agenda-${todayKey()}.json`
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  const importData = async (file: File) => {
    try {
      const json = JSON.parse(await file.text())
      if (json?.app !== 'agenda' || typeof json.data?.tasks !== 'object') throw new Error()
      if (!window.confirm('Trocar tudo o que está na agenda pelo conteúdo deste arquivo?')) return
      useAgenda.getState().replaceAll(json.data)
      toast('Backup restaurado')
    } catch {
      toast('Esse arquivo não é um backup da agenda')
    }
  }

  return (
    <div className="note-block">
      <h3>Conta</h3>
      <form
        className="field__row"
        onSubmit={async (e) => {
          e.preventDefault()
          const err = await updateName(name)
          toast(err ?? 'Nome atualizado na capa')
        }}
      >
        <input className="field__input field__input--hand" value={name} onChange={(e) => setName(e.target.value)} aria-label="Seu nome na capa" maxLength={60} />
        {name.trim() !== user.name && (
          <button type="submit" className="btn btn--sm">
            Salvar
          </button>
        )}
      </form>
      <p className="hint">{user.local ? 'Modo local: os dados ficam só neste aparelho.' : user.email}</p>
      {!user.local && <SyncLine />}
      <div className="row-btns">
        <button type="button" className="btn btn--sm" onClick={exportData}>
          <Download size={15} aria-hidden /> Baixar backup
        </button>
        <button type="button" className="btn btn--sm" onClick={() => fileRef.current?.click()}>
          <Upload size={15} aria-hidden /> Restaurar
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void importData(f)
            e.target.value = ''
          }}
        />
        <button type="button" className="btn btn--sm btn--ghost btn--danger" onClick={() => void signOut()}>
          <LogOut size={15} aria-hidden /> Sair
        </button>
      </div>
    </div>
  )
}
