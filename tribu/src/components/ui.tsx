import { useEffect, useState, type ReactNode } from 'react'
import { initials } from '../lib/utils'

export function Avatar({
  name, url, size = 'md',
}: { name: string; url?: string | null; size?: 'sm' | 'md' | 'lg' }) {
  const cls = `avatar${size === 'lg' ? ' lg' : size === 'sm' ? ' sm' : ''}`
  if (url) return <img className={cls} src={url} alt="" />
  return <div className={cls} aria-hidden>{initials(name)}</div>
}

export type Tone = 'ok' | 'warn' | 'bad' | 'brand' | 'mute'

export function ChoiceGroup<T extends string>({
  value, options, onChange, disabled,
}: {
  value: T | null
  options: Array<{ value: T; label: string; tone: Tone }>
  onChange?: (v: T) => void
  disabled?: boolean
}) {
  return (
    <div className="choices" role="group">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="choice"
          data-tone={o.tone}
          aria-pressed={value === o.value}
          disabled={disabled}
          onClick={() => onChange?.(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Pill({ children, tone = 'brand' }: { children: ReactNode; tone?: Tone }) {
  return <span className="pill" data-tone={tone}>{children}</span>
}

export function Sheet({
  title, onClose, children,
}: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grab" />
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}

export function Empty({ icon = '🌿', children }: { icon?: string; children: ReactNode }) {
  return (
    <div className="empty">
      <span className="big" aria-hidden>{icon}</span>
      {children}
    </div>
  )
}

export function Spinner() {
  return <div className="spinner" role="status" aria-label="Cargando" />
}

export function Banner({
  tone = 'info', children,
}: { tone?: 'info' | 'warn' | 'bad'; children: ReactNode }) {
  return <div className="banner" data-tone={tone}>{children}</div>
}

/** Aviso flotante "Guardado" que se va solo. */
export function useToast() {
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => {
    if (!msg) return
    const t = setTimeout(() => setMsg(null), 1600)
    return () => clearTimeout(t)
  }, [msg])
  const node = msg ? <div className="saved">{msg}</div> : null
  return { toast: setMsg, node }
}

export const Icon = {
  home: <Svg d="M3 10.5 12 3l9 7.5M5.5 9.5V20h13V9.5" />,
  book: <Svg d="M4 5.5A2 2 0 0 1 6 3.5h5v16H6a2 2 0 0 0-2 2zM20 5.5a2 2 0 0 0-2-2h-5v16h5a2 2 0 0 1 2 2z" />,
  box: <Svg d="M3 8h18v12H3zM3 8l2-4h14l2 4M9.5 12h5" />,
  kids: <Svg d="M12 7.5a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4zM6.5 21v-5.5M17.5 21v-5.5M6.5 15.5h11V12a5.5 5.5 0 0 0-11 0z" />,
  doc: <Svg d="M6 3h7l5 5v13H6zM13 3v5h5M9 13h6M9 17h4" />,
  gear: <Svg d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z M19.4 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7.4 7.4 0 0 0-2-1.2L14.6 3H9.4L9 5.7a7.4 7.4 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-1c.6.5 1.3.9 2 1.2l.4 2.7h5.2l.4-2.7c.7-.3 1.4-.7 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z" />,
}

function Svg({ d }: { d: string }) {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d={d}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
