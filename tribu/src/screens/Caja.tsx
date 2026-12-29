import { useEffect, useState } from 'react'
import { Screen } from '../components/AppShell'
import { Avatar, ChoiceGroup, Empty, Sheet, Spinner, useToast, type Tone } from '../components/ui'
import { api } from '../lib/data'
import type { Child, Stock3, Supply } from '../lib/types'
import { formatShortDate } from '../lib/utils'

const STOCK_OPTS: Array<{ value: Stock3; label: string; tone: Tone }> = [
  { value: 'nada', label: 'Nada', tone: 'bad' },
  { value: 'poco', label: 'Poco', tone: 'warn' },
  { value: 'mucho', label: 'Mucho', tone: 'ok' },
]

export default function Caja() {
  const [children, setChildren] = useState<Child[]>([])
  const [supplies, setSupplies] = useState<Supply[]>([])
  const [loading, setLoading] = useState(true)
  const [adding, setAdding] = useState<Child | null>(null)
  const [newLabel, setNewLabel] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { toast, node } = useToast()

  function fail(what: string, e: unknown) {
    console.error(e)
    setError(`${what}: ${e instanceof Error ? e.message : String(e)}`)
  }

  useEffect(() => {
    void Promise.all([api().listChildren(), api().listSupplies()]).then(([c, s]) => {
      setChildren(c)
      setSupplies(s)
      setLoading(false)
    })
  }, [])

  async function set(childId: string, item: string, level: Stock3) {
    setError(null)
    try {
      const saved = await api().setSupply(childId, item, level)
      setSupplies((prev) => prev.map((s) => (s.id === saved.id ? saved : s)))
      toast(level === 'nada' ? 'Aviso enviado a la familia' : 'Guardado ✓')
    } catch (e) {
      fail('No se ha podido guardar', e)
    }
  }

  async function add() {
    if (!adding || !newLabel.trim()) return
    setError(null)
    try {
      const s = await api().addSupplyItem(adding.id, newLabel.trim())
      setSupplies((prev) => [...prev, s])
      setNewLabel('')
      setAdding(null)
      toast('Añadido ✓')
    } catch (e) {
      fail('No se ha podido añadir', e)
    }
  }

  async function remove(id: string) {
    setError(null)
    try {
      await api().removeSupplyItem(id)
      setSupplies((prev) => prev.filter((s) => s.id !== id))
    } catch (e) {
      fail('No se ha podido borrar', e)
    }
  }

  if (loading) {
    return <Screen title="Caja"><Spinner /></Screen>
  }

  return (
    <Screen title="Caja" subtitle="Lo que hay que reponer">
      {node}
      {error && (
        <div className="saved" role="alert" style={{ zIndex: 100, width: '90%', maxWidth: 420 }} onClick={() => setError(null)}>
          ⚠️ {error} (toca para cerrar)
        </div>
      )}
      <p className="hint" style={{ marginTop: 0, marginBottom: 14 }}>
        Cuando marcas <b>Poco</b> o <b>Nada</b>, la familia lo ve al abrir la app.
        No hace falta mandar ningún mensaje.
      </p>

      {children.length === 0 && <Empty icon="📦">Da de alta a un peque para tener su caja.</Empty>}

      {children.map((c) => {
        const items = supplies.filter((s) => s.child_id === c.id)
        return (
          <section className="card" key={c.id}>
            <div className="card-head">
              <Avatar name={c.short_name} url={c.photo_url} size="sm" />
              <h2 style={{ flex: 1 }}>{c.short_name}</h2>
              <button className="btn ghost sm" onClick={() => setAdding(c)}>＋</button>
            </div>
            <div className="stack">
              {items.map((s) => (
                <div key={s.id}>
                  <div className="spread" style={{ marginBottom: 6 }}>
                    <span className="row-label" style={{ margin: 0 }}>{s.label}</span>
                    <span className="small muted">
                      {formatShortDate(s.updated_at.slice(0, 10))}
                      {!['ropa', 'panales', 'toallitas'].includes(s.item) && (
                        <button
                          className="btn danger sm"
                          style={{ marginLeft: 8, minHeight: 26, padding: '0 8px' }}
                          onClick={() => void remove(s.id)}
                        >
                          borrar
                        </button>
                      )}
                    </span>
                  </div>
                  <ChoiceGroup
                    value={s.level}
                    options={STOCK_OPTS}
                    onChange={(v) => void set(c.id, s.item, v)}
                  />
                </div>
              ))}
            </div>
          </section>
        )
      })}

      {adding && (
        <Sheet title={`Añadir a la caja de ${adding.short_name}`} onClose={() => setAdding(null)}>
          <div className="field">
            <label htmlFor="lbl">¿Qué quieres controlar?</label>
            <input
              id="lbl" className="input" autoFocus placeholder="Crema, leche de fórmula, chupete…"
              value={newLabel} onChange={(e) => setNewLabel(e.target.value)}
            />
          </div>
          <button className="btn block" onClick={() => void add()} disabled={!newLabel.trim()}>
            Añadir
          </button>
        </Sheet>
      )}
    </Screen>
  )
}
