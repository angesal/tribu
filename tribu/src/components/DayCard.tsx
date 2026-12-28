import { useEffect, useRef, useState } from 'react'
import type { Child, DailyLog, Level3 } from '../lib/types'
import { Avatar, ChoiceGroup, Pill, type Tone } from './ui'

const LEVEL_OPTS: Array<{ value: Level3; label: string; tone: Tone }> = [
  { value: 'nada', label: 'Nada', tone: 'bad' },
  { value: 'poco', label: 'Poco', tone: 'warn' },
  { value: 'bien', label: 'Bien', tone: 'ok' },
]

const TONE_OF: Record<Level3, Tone> = { nada: 'bad', poco: 'warn', bien: 'ok' }

export function DayCard({
  child, log, editable, onChange, right,
}: {
  child: Child
  log: DailyLog | null
  editable: boolean
  onChange?: (patch: Partial<DailyLog>) => void
  right?: React.ReactNode
}) {
  const [comment, setComment] = useState(log?.comment ?? '')
  const [open, setOpen] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    setComment(log?.comment ?? '')
  }, [log?.id, log?.comment])

  // Guardado automatico del comentario (debounce): sin boton de guardar.
  function editComment(v: string) {
    setComment(v)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => onChange?.({ comment: v.trim() || null }), 700)
  }

  return (
    <section className="card">
      <div className="card-head">
        <Avatar name={child.short_name} url={child.photo_url} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 className="truncate">{child.short_name}</h2>
          {hasAllergy(child.allergies) && (
            <div className="small" style={{ color: 'var(--bad)' }}>
              ⚠︎ {child.allergies!.split('.')[0]}
            </div>
          )}
        </div>
        {right}
      </div>

      {editable ? (
        <div className="stack">
          <div>
            <div className="row-label"><span className="emoji">😴</span> Ha dormido</div>
            <ChoiceGroup
              value={log?.sleep ?? null}
              options={LEVEL_OPTS}
              onChange={(v) => onChange?.({ sleep: v })}
            />
          </div>
          <div>
            <div className="row-label"><span className="emoji">🍽️</span> Ha comido</div>
            <ChoiceGroup
              value={log?.food ?? null}
              options={LEVEL_OPTS}
              onChange={(v) => onChange?.({ food: v })}
            />
          </div>
          <div>
            <div className="row-label"><span className="emoji">🚼</span> Caca</div>
            <ChoiceGroup
              value={log?.poo === null || log?.poo === undefined ? null : log.poo ? 'si' : 'no'}
              options={[
                { value: 'no', label: 'No', tone: 'mute' },
                { value: 'si', label: 'Sí', tone: 'brand' },
              ]}
              onChange={(v) => onChange?.({ poo: v === 'si' })}
            />
          </div>

          {open || comment ? (
            <textarea
              className="textarea"
              placeholder="¿Algo que contar de hoy? (se guarda solo)"
              value={comment}
              onChange={(e) => editComment(e.target.value)}
            />
          ) : (
            <button className="btn ghost block sm" onClick={() => setOpen(true)}>
              ＋ Añadir comentario
            </button>
          )}
        </div>
      ) : (
        <ReadOnlyDay log={log} />
      )}
    </section>
  )
}

export function ReadOnlyDay({ log }: { log: DailyLog | null }) {
  const nothing = !log || (log.sleep === null && log.food === null && log.poo === null && !log.comment)
  if (nothing) {
    return (
      <p className="muted small" style={{ margin: 0 }}>
        Todavía no hay registro de este día.
      </p>
    )
  }
  return (
    <div className="stack">
      <div className="inline">
        <Pill tone={log!.sleep ? TONE_OF[log!.sleep] : 'mute'}>
          😴 {log!.sleep ? cap(log!.sleep) : 'Sin dato'}
        </Pill>
        <Pill tone={log!.food ? TONE_OF[log!.food] : 'mute'}>
          🍽️ {log!.food ? cap(log!.food) : 'Sin dato'}
        </Pill>
        <Pill tone={log!.poo === null ? 'mute' : log!.poo ? 'brand' : 'mute'}>
          🚼 {log!.poo === null ? 'Sin dato' : log!.poo ? 'Sí' : 'No'}
        </Pill>
      </div>
      {log!.comment && <p className="postbody" style={{ margin: 0 }}>{log!.comment}</p>}
    </div>
  )
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** No avisamos en rojo cuando el texto es un "ninguna" educado. */
export function hasAllergy(text: string | null): boolean {
  if (!text) return false
  return !/^\s*(ninguna|ninguno|no|n\/a|-)\b/i.test(text)
}
