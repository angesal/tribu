import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Screen } from '../components/AppShell'
import { ReadOnlyDay } from '../components/DayCard'
import { Avatar, Empty, Pill, Spinner } from '../components/ui'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import type { Child, DailyLog, Doc, Supply } from '../lib/types'
import { ageLabel, formatShortDate, relativeDay } from '../lib/utils'

export default function PerfilNino() {
  const { id = '' } = useParams()
  const { isAdmin, profile } = useSession()
  const [child, setChild] = useState<Child | null>(null)
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [supplies, setSupplies] = useState<Supply[]>([])
  const [docs, setDocs] = useState<Doc[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<'info' | 'historial'>('info')

  useEffect(() => {
    void Promise.all([
      api().getChild(id),
      api().getChildLogs(id, 30),
      api().listSupplies(id),
      api().listDocs(),
    ]).then(([c, l, s, d]) => {
      setChild(c)
      setLogs(l)
      setSupplies(s)
      setDocs(d.filter((x) => x.child_id === id))
      setLoading(false)
    })
  }, [id])

  if (loading) return <Screen title="Ficha" back><Spinner /></Screen>

  const allowed = isAdmin || profile?.child_ids.includes(id)
  if (!child || !allowed) {
    return (
      <Screen title="Ficha" back>
        <Empty icon="🔒">No tienes acceso a esta ficha.</Empty>
      </Screen>
    )
  }

  return (
    <Screen title={child.short_name} back>
      <section className="card" style={{ textAlign: 'center' }}>
        <div style={{ display: 'grid', placeItems: 'center', gap: 10 }}>
          <Avatar name={child.short_name} url={child.photo_url} size="lg" />
          <div>
            <h2 style={{ fontSize: 20 }}>{child.full_name || child.short_name}</h2>
            <div className="small muted">
              🎂 {formatShortDate(child.birthdate)} · {ageLabel(child.birthdate)}
            </div>
          </div>
          {isAdmin && (
            <Link className="btn ghost sm" to="/ninos">Editar en Peques</Link>
          )}
        </div>
      </section>

      <div className="choices" style={{ marginBottom: 14 }}>
        <button
          className="choice" data-tone="brand" aria-pressed={tab === 'info'}
          onClick={() => setTab('info')}
        >Información</button>
        <button
          className="choice" data-tone="brand" aria-pressed={tab === 'historial'}
          onClick={() => setTab('historial')}
        >Historial</button>
      </div>

      {tab === 'info' ? (
        <>
          <section className="card">
            <h3 style={{ color: 'var(--bad)', fontSize: 15, marginBottom: 6 }}>
              Alergias o enfermedades
            </h3>
            <p className="postbody" style={{ margin: 0 }}>
              {child.allergies || 'Ninguna alergia o enfermedad registrada.'}
            </p>
          </section>

          <section className="card">
            <h3 style={{ color: 'var(--warn)', fontSize: 15, marginBottom: 6 }}>
              Otra información
            </h3>
            <p className="postbody" style={{ margin: 0 }}>
              {child.other_info || 'Ninguna otra información.'}
            </p>
          </section>

          {child.emergency_contact && (
            <section className="card">
              <h3 style={{ fontSize: 15, marginBottom: 6 }}>Contacto de emergencia</h3>
              <p className="postbody" style={{ margin: 0 }}>{child.emergency_contact}</p>
            </section>
          )}

          <section className="card">
            <div className="card-head"><h2 style={{ fontSize: 16 }}>Su caja</h2></div>
            <div className="inline">
              {supplies.map((s) => (
                <Pill key={s.id} tone={s.level === 'mucho' ? 'ok' : s.level === 'poco' ? 'warn' : 'bad'}>
                  {s.label}: {s.level}
                </Pill>
              ))}
              {supplies.length === 0 && <span className="muted small">Sin artículos.</span>}
            </div>
            {isAdmin && (
              <Link className="btn ghost sm" to="/caja" style={{ marginTop: 12 }}>
                Actualizar caja
              </Link>
            )}
          </section>

          {docs.length > 0 && (
            <section className="card">
              <div className="card-head"><h2 style={{ fontSize: 16 }}>Sus papeles</h2></div>
              <div className="list">
                {docs.map((d) => (
                  <Link className="tile" key={d.id} to="/documentos" style={{ boxShadow: 'none', border: '1px solid var(--line)' }}>
                    <span className="grow">
                      <span className="name truncate" style={{ display: 'block' }}>{d.title}</span>
                      <span className="meta">{d.status}</span>
                    </span>
                    <span className="chev">›</span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <>
          {logs.length === 0 && <Empty icon="📔">Todavía no hay días registrados.</Empty>}
          {logs.map((l) => (
            <section className="card" key={l.id}>
              <div className="spread" style={{ marginBottom: 10 }}>
                <b style={{ fontSize: 15 }}>{relativeDay(l.date)}</b>
                <span className="small muted">{formatShortDate(l.date)}</span>
              </div>
              <ReadOnlyDay log={l} />
            </section>
          ))}
        </>
      )}
    </Screen>
  )
}
