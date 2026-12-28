import { useEffect, useState } from 'react'
import { Avatar, Sheet } from './ui'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import type { Child } from '../lib/types'
import { ageLabel } from '../lib/utils'

/** "2026-2027" -> "2027-2028" */
function nextYearOf(year: string): string {
  const m = /^(\d{4})-(\d{4})$/.exec(year.trim())
  if (!m) return year
  return `${Number(m[1]) + 1}-${Number(m[2]) + 1}`
}

/**
 * Cierre de curso.
 *
 * Es la única operación del año que toca varias cosas a la vez, y hacerla a
 * mano en tres pantallas distintas es la forma segura de dejársela a medias.
 * Aquí se hace en un sitio y se explica qué va a pasar antes de pulsar.
 */
export function CerrarCursoSheet({ onClose }: { onClose: () => void }) {
  const { house, setHouse } = useSession()
  const [children, setChildren] = useState<Child[]>([])
  const [leaving, setLeaving] = useState<string[]>([])
  const [nextYear, setNextYear] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void api().listChildren().then(setChildren)
    setNextYear(nextYearOf(house?.current_school_year ?? ''))
  }, [house?.current_school_year])

  async function run() {
    if (!nextYear.trim()) return
    setBusy(true)
    setError(null)
    try {
      const updated = await api().closeSchoolYear(nextYear.trim(), leaving)
      setDone(nextYear.trim())
      setHouse(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido cerrar el curso')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <Sheet title="Curso cerrado" onClose={onClose}>
        <p style={{ marginTop: 0 }}>
          Ya estás en el curso <b>{done}</b>.
        </p>
        <ul className="postbody" style={{ paddingLeft: 18 }}>
          <li>Las entradas nuevas del blog serán de este curso.</li>
          {leaving.length > 0 && (
            <li>
              {leaving.length === 1 ? 'La familia que se va' : 'Las familias que se van'} deja
              de ver lo que publiques a partir de ahora, pero conserva el
              historial de su peque.
            </li>
          )}
          <li>
            Da de alta a los peques nuevos en <b>Peques</b> e invita a sus familias.
          </li>
        </ul>
        <p className="hint">
          Avisa a quien se va de que puede descargarse sus recuerdos desde
          <b> Cuenta → Descargar nuestros datos</b>. Es buen momento.
        </p>
        <button className="btn block" onClick={onClose}>Entendido</button>
      </Sheet>
    )
  }

  return (
    <Sheet title="Cerrar curso" onClose={onClose}>
      <p className="muted small" style={{ marginTop: 0 }}>
        Vas a cerrar el curso <b>{house?.current_school_year}</b>. Nada se borra:
        el historial de cada peque se queda donde está.
      </p>

      <div className="field">
        <label>Curso que empieza</label>
        <input
          className="input"
          value={nextYear}
          onChange={(e) => setNextYear(e.target.value)}
          placeholder="2027-2028"
        />
      </div>

      <div className="field">
        <label>¿Quién sigue y quién se va?</label>
        <div className="stack">
          {children.map((c) => {
            const se_va = leaving.includes(c.id)
            return (
              <button
                key={c.id}
                className="tile"
                style={{
                  boxShadow: 'none',
                  border: `1.5px solid ${se_va ? 'var(--bad)' : 'var(--line)'}`,
                }}
                onClick={() =>
                  setLeaving((prev) =>
                    se_va ? prev.filter((x) => x !== c.id) : [...prev, c.id],
                  )
                }
              >
                <Avatar name={c.short_name} url={c.photo_url} size="sm" />
                <span className="grow">
                  <span className="name" style={{ display: 'block' }}>{c.short_name}</span>
                  <span className="meta">{ageLabel(c.birthdate)}</span>
                </span>
                <span className="small" style={{ color: se_va ? 'var(--bad)' : 'var(--ink-3)' }}>
                  {se_va ? 'Se va' : 'Sigue'}
                </span>
              </button>
            )
          })}
          {children.length === 0 && (
            <p className="muted small">No hay peques en activo.</p>
          )}
        </div>
      </div>

      <div className="banner" data-tone="info">
        <span>ℹ️</span>
        <span>
          Quien se va deja de ver el blog a partir de este curso, pero su
          familia conserva el historial de su peque para descargarlo.
        </span>
      </div>

      {error && (
        <div className="banner" data-tone="bad">
          <span>⚠︎</span>
          <span>{error}</span>
        </div>
      )}

      <button className="btn block" disabled={busy || !nextYear.trim()} onClick={() => void run()}>
        {busy
          ? 'Cerrando…'
          : `Cerrar ${house?.current_school_year} y empezar ${nextYear}`}
      </button>
    </Sheet>
  )
}
