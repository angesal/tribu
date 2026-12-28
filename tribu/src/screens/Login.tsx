import { useEffect, useState } from 'react'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import { Avatar } from '../components/ui'

export default function Login() {
  const { signIn, notice, clearNotice } = useSession()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [accounts, setAccounts] = useState<Array<{ email: string; label: string; role: string }>>([])
  const [houseName, setHouseName] = useState<string | null>(null)
  const isDemo = api().kind === 'demo'

  useEffect(() => {
    void api().demoAccounts?.().then(setAccounts)
    void api().previewHouse?.().then((h) => setHouseName(h?.name ?? null))
  }, [])

  async function submit(mail = email) {
    const value = mail.trim()
    if (!value) return
    setBusy(true)
    setError(null)
    clearNotice()
    try {
      const entered = await signIn(value)
      if (!entered) setSent(value)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No hemos podido entrar')
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <div className="login">
        <div className="brandmark" aria-hidden>
          <span style={{ fontSize: 30 }}>📬</span>
        </div>
        <h1>Mira tu correo</h1>
        <p className="lede">
          Te hemos enviado un enlace a <b>{sent}</b>. Ábrelo en este mismo móvil y
          entrarás directamente. No hay contraseña que recordar.
        </p>
        <p className="hint">
          El enlace caduca en una hora. Si no lo ves, mira en spam o en
          «Promociones».
        </p>
        <button
          className="btn ghost block"
          style={{ marginTop: 18 }}
          onClick={() => {
            setSent(null)
            setEmail('')
          }}
        >
          Usar otro correo
        </button>
      </div>
    )
  }

  return (
    <div className="login">
      <div className="brandmark">
        <svg width="34" height="34" viewBox="0 0 64 64" aria-hidden>
          <path d="M12 34 32 18l20 16" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M17 33v13a2 2 0 0 0 2 2h26a2 2 0 0 0 2-2V33" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="40" r="5" fill="#f2c4a0" />
        </svg>
      </div>
      <h1>Tribu</h1>
      <p className="lede">
        El día de tu peque, en dos toques.
        {isDemo && houseName && (
          <>
            <br />
            <b>Demo preparada para {houseName}.</b>
          </>
        )}
      </p>

      {(error || notice) && (
        <div className="banner" data-tone="bad" style={{ marginBottom: 16 }}>
          <span>⚠︎</span>
          <span>{error ?? notice}</span>
        </div>
      )}

      {isDemo ? (
        <>
          <div className="section-title" style={{ marginTop: 0 }}>Entrar como…</div>
          {accounts.map((a) => (
            <button
              key={a.email}
              className="demo-chip"
              disabled={busy}
              onClick={() => void submit(a.email)}
            >
              <Avatar name={a.label} size="sm" />
              <span className="grow">
                <span className="name truncate" style={{ display: 'block' }}>{a.label}</span>
                <span className="role">{a.role}</span>
              </span>
              <span className="chev">›</span>
            </button>
          ))}
          <p className="hint" style={{ marginTop: 14 }}>
            Versión de demostración: los datos se guardan solo en este móvil y son
            de ejemplo. Nada de lo que escribas sale de aquí.
          </p>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <div className="field">
            <label htmlFor="email">Tu correo</label>
            <input
              id="email"
              className="input"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              placeholder="nombre@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <div className="hint">
              Te mandamos un enlace para entrar. Sin contraseñas.
            </div>
          </div>
          <button className="btn block" disabled={busy || !email.trim()}>
            {busy ? 'Enviando…' : 'Enviarme el enlace'}
          </button>
          <p className="hint" style={{ marginTop: 18 }}>
            Usa el mismo correo que le diste a tu madre de día. Si no te reconoce,
            pídele que te dé de alta.
          </p>
        </form>
      )}
    </div>
  )
}
