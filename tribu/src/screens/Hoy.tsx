import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Screen } from '../components/AppShell'
import { DayCard, ReadOnlyDay } from '../components/DayCard'
import { Avatar, Banner, Empty, Pill, Spinner, useToast } from '../components/ui'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import type { Child, DailyLog, Supply } from '../lib/types'
import { addDays, relativeDay, toISODate } from '../lib/utils'

export default function Hoy() {
  const { isAdmin } = useSession()
  return isAdmin ? <HoyAdmin /> : <HoyFamilia />
}

/* ------------------------------------------------------------------ */
/* Vista de la madre de día: registrar el día de los 4 peques          */
/* ------------------------------------------------------------------ */

function HoyAdmin() {
  const { house } = useSession()
  const today = toISODate()
  const [date, setDate] = useState(today)
  const [children, setChildren] = useState<Child[]>([])
  const [logs, setLogs] = useState<Record<string, DailyLog>>({})
  const [supplies, setSupplies] = useState<Supply[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { toast, node } = useToast()

  const load = useCallback(async () => {
    setLoading(true)
    const [cs, ls, sp] = await Promise.all([
      api().listChildren(),
      api().getLogs(date),
      api().listSupplies(),
    ])
    setChildren(cs)
    setLogs(Object.fromEntries(ls.map((l) => [l.child_id, l])))
    setSupplies(sp)
    setLoading(false)
  }, [date])

  useEffect(() => {
    void load()
  }, [load])

  async function update(childId: string, patch: Partial<DailyLog>) {
    setError(null)
    try {
      const saved = await api().saveLog(childId, date, patch)
      setLogs((prev) => ({ ...prev, [childId]: saved }))
      toast('Guardado ✓')
    } catch (e) {
      console.error(e)
      setError(`No se ha podido guardar: ${e instanceof Error ? e.message : String(e)}`)
    }
  }

  const lowSupplies = supplies.filter((s) => s.level !== 'mucho')
  const pending = children.filter((c) => {
    const l = logs[c.id]
    return !l || l.sleep === null || l.food === null || l.poo === null
  })

  return (
    <Screen title={house?.name ?? 'Tribu'} subtitle={house?.tagline ?? undefined}>
      {node}
      {error && (
        <div className="saved" role="alert" style={{ zIndex: 100, width: '90%', maxWidth: 420 }} onClick={() => setError(null)}>
          ⚠️ {error} (toca para cerrar)
        </div>
      )}

      <div className="daynav">
        <button onClick={() => setDate(addDays(date, -1))} aria-label="Día anterior">‹</button>
        <span className="label">{relativeDay(date, today)}</span>
        <button
          onClick={() => setDate(addDays(date, 1))}
          disabled={date >= today}
          aria-label="Día siguiente"
        >›</button>
      </div>

      {!loading && pending.length > 0 && date === today && (
        <Banner tone="warn">
          <span>⏳</span>
          <span>
            Te faltan <b>{pending.length}</b> de {children.length} por completar:{' '}
            {pending.map((c) => c.short_name).join(', ')}.
          </span>
        </Banner>
      )}

      {!loading && lowSupplies.length > 0 && (
        <Link to="/caja" style={{ textDecoration: 'none' }}>
          <Banner tone="info">
            <span>📦</span>
            <span>
              <b>{lowSupplies.length}</b> aviso{lowSupplies.length > 1 ? 's' : ''} de caja.
              Las familias lo ven en su pantalla de inicio. Ver caja ›
            </span>
          </Banner>
        </Link>
      )}

      {loading ? (
        <Spinner />
      ) : children.length === 0 ? (
        <Empty icon="👶">
          Todavía no has dado de alta a ningún peque.
          <div style={{ marginTop: 14 }}>
            <Link className="btn subtle" to="/ninos">Añadir el primero</Link>
          </div>
        </Empty>
      ) : (
        children.map((c) => (
          <DayCard
            key={c.id}
            child={c}
            log={logs[c.id] ?? null}
            editable
            onChange={(patch) => void update(c.id, patch)}
            right={
              <Link className="btn ghost sm" to={`/nino/${c.id}`}>Ficha</Link>
            }
          />
        ))
      )}
    </Screen>
  )
}

/* ------------------------------------------------------------------ */
/* Vista de la familia: cómo ha ido el día                             */
/* ------------------------------------------------------------------ */

function HoyFamilia() {
  const { house, profile } = useSession()
  const today = toISODate()
  const [date, setDate] = useState(today)
  const [children, setChildren] = useState<Child[]>([])
  const [logs, setLogs] = useState<Record<string, DailyLog>>({})
  const [supplies, setSupplies] = useState<Supply[]>([])
  const [loading, setLoading] = useState(true)

  const mine = useMemo(
    () => children.filter((c) => profile?.child_ids.includes(c.id)),
    [children, profile],
  )

  useEffect(() => {
    let alive = true
    setLoading(true)
    void Promise.all([api().listChildren(), api().getLogs(date), api().listSupplies()]).then(
      ([cs, ls, sp]) => {
        if (!alive) return
        setChildren(cs)
        setLogs(Object.fromEntries(ls.map((l) => [l.child_id, l])))
        setSupplies(sp)
        setLoading(false)
      },
    )
    return () => {
      alive = false
    }
  }, [date])

  const myLow = supplies.filter(
    (s) => profile?.child_ids.includes(s.child_id) && s.level !== 'mucho',
  )

  return (
    <Screen title={house?.name ?? 'Tribu'} subtitle={house?.tagline ?? undefined}>
      <div className="daynav">
        <button onClick={() => setDate(addDays(date, -1))} aria-label="Día anterior">‹</button>
        <span className="label">{relativeDay(date, today)}</span>
        <button onClick={() => setDate(addDays(date, 1))} disabled={date >= today} aria-label="Día siguiente">›</button>
      </div>

      {myLow.length > 0 && (
        <Banner tone={myLow.some((s) => s.level === 'nada') ? 'bad' : 'warn'}>
          <span>📦</span>
          <span>
            Hay que reponer:{' '}
            <b>
              {myLow
                .map((s) => {
                  const c = children.find((x) => x.id === s.child_id)
                  const who = mine.length > 1 && c ? ` de ${c.short_name}` : ''
                  return `${s.label.toLowerCase()}${who} (${s.level})`
                })
                .join(', ')}
            </b>
            .
          </span>
        </Banner>
      )}

      {loading ? (
        <Spinner />
      ) : mine.length === 0 ? (
        <Empty icon="🔒">
          Tu cuenta todavía no está vinculada a ningún peque.
          Escríbele a {house?.name} para que lo active.
        </Empty>
      ) : (
        mine.map((c) => (
          <section className="card" key={c.id}>
            <div className="card-head">
              <Avatar name={c.short_name} url={c.photo_url} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <h2 className="truncate">{c.short_name}</h2>
                <div className="small muted">{relativeDay(date, today)}</div>
              </div>
              <Link className="btn ghost sm" to={`/nino/${c.id}`}>Ficha</Link>
            </div>
            <ReadOnlyDay log={logs[c.id] ?? null} />
            <div className="divider" />
            <div className="small muted" style={{ marginBottom: 6 }}>Su caja</div>
            <div className="inline">
              {supplies
                .filter((s) => s.child_id === c.id)
                .map((s) => (
                  <Pill
                    key={s.id}
                    tone={s.level === 'mucho' ? 'ok' : s.level === 'poco' ? 'warn' : 'bad'}
                  >
                    {s.label}: {s.level}
                  </Pill>
                ))}
            </div>
          </section>
        ))
      )}

      <div className="grid4" style={{ marginTop: 6 }}>
        <Link className="quick" to="/blog"><span className="ic">📰</span>Blog</Link>
        <Link className="quick" to="/documentos"><span className="ic">📄</span>Papeles</Link>
        {mine[0] && (
          <Link className="quick" to={`/nino/${mine[0].id}`}><span className="ic">🧸</span>Ficha</Link>
        )}
        <Link className="quick" to="/cuenta"><span className="ic">⚙️</span>Cuenta</Link>
      </div>
    </Screen>
  )
}
