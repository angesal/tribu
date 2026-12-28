import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Screen } from '../components/AppShell'
import { ExportSheet } from '../components/ExportSheet'
import { CerrarCursoSheet } from '../components/CerrarCursoSheet'
import { Banner, Sheet, useToast } from '../components/ui'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import type { AdminLink, House } from '../lib/types'
import { toISODate, uid } from '../lib/utils'

const PALETTE = [
  { name: 'Barro', brand: '#8a6a52', bg: '#faf7f4' },
  { name: 'Oliva', brand: '#6f8060', bg: '#f7f9f4' },
  { name: 'Terracota', brand: '#c06b4d', bg: '#fdf6f2' },
  { name: 'Azul', brand: '#5b7fa6', bg: '#f4f7fa' },
  { name: 'Ciruela', brand: '#8a5f7a', bg: '#faf5f9' },
  { name: 'Mostaza', brand: '#b18b3e', bg: '#fbf8f0' },
]

export default function Ajustes() {
  const { house, profile, setHouse, signOut } = useSession()
  const navigate = useNavigate()
  const { toast, node } = useToast()
  const [editLink, setEditLink] = useState<Partial<AdminLink> | null>(null)
  const [exporting, setExporting] = useState(false)
  const [cerrando, setCerrando] = useState(false)
  const [busy, setBusy] = useState(false)

  if (!house) return null

  async function patch(p: Partial<House>) {
    setBusy(true)
    const updated = await api().updateHouse(p)
    setHouse(updated)
    setBusy(false)
    toast('Guardado ✓')
  }

  const daysLeft = house.trial_ends_at
    ? Math.ceil(
        (new Date(house.trial_ends_at + 'T12:00:00').getTime() -
          new Date(toISODate() + 'T12:00:00').getTime()) /
          86400000,
      )
    : null

  return (
    <Screen title="Ajustes">
      {node}

      {house.plan === 'trial' && daysLeft !== null && (
        <Banner tone={daysLeft <= 3 ? 'warn' : 'info'}>
          <span>✨</span>
          <span>
            Prueba gratuita: te quedan <b>{Math.max(0, daysLeft)} días</b>.
            Después son 96 € al año, sin límite de familias.{' '}
            <Link to="/suscripcion">Ver planes ›</Link>
          </span>
        </Banner>
      )}

      <div className="section-title">Tu casa</div>
      <section className="card">
        <div className="field">
          <label>Nombre</label>
          <input
            className="input" defaultValue={house.name}
            onBlur={(e) => e.target.value !== house.name && void patch({ name: e.target.value })}
          />
        </div>
        <div className="field">
          <label>Frase corta</label>
          <input
            className="input" defaultValue={house.tagline ?? ''}
            placeholder="Casa de crianza en Chamberí · 0-3 años"
            onBlur={(e) => void patch({ tagline: e.target.value || null })}
          />
        </div>
        <div className="field">
          <label>Tu web</label>
          <input
            className="input" defaultValue={house.website_url ?? ''}
            placeholder="https://latribudezurbano.carrd.co/"
            onBlur={(e) => void patch({ website_url: e.target.value || null })}
          />
        </div>
        <div className="field">
          <label>Instagram</label>
          <input
            className="input" defaultValue={house.instagram_url ?? ''}
            placeholder="https://instagram.com/…"
            onBlur={(e) => void patch({ instagram_url: e.target.value || null })}
          />
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>Curso escolar actual</label>
          <div className="spread">
            <b style={{ fontSize: 17 }}>{house.current_school_year}</b>
            <button className="btn ghost sm" onClick={() => setCerrando(true)}>
              Cerrar curso
            </button>
          </div>
          <div className="hint">
            En junio, «Cerrar curso» pasa la casa al siguiente y marca quién se va.
          </div>
        </div>
      </section>

      <div className="section-title">Color</div>
      <section className="card">
        <div className="grid2">
          {PALETTE.map((p) => (
            <button
              key={p.name}
              className="tile"
              style={{
                boxShadow: 'none',
                border: `2px solid ${house.brand_color === p.brand ? p.brand : 'var(--line)'}`,
              }}
              disabled={busy}
              onClick={() => void patch({ brand_color: p.brand, bg_color: p.bg })}
            >
              <span
                style={{
                  width: 26, height: 26, borderRadius: 8, background: p.brand, flex: 'none',
                }}
              />
              <span className="grow name">{p.name}</span>
            </button>
          ))}
        </div>
        <div className="field" style={{ marginTop: 14, marginBottom: 0 }}>
          <label>O elige el tuyo</label>
          <div className="inline">
            <input
              type="color" defaultValue={house.brand_color}
              style={{ width: 54, height: 44, border: 0, background: 'none' }}
              onChange={(e) => void patch({ brand_color: e.target.value })}
              aria-label="Color de marca"
            />
            <input
              type="color" defaultValue={house.bg_color}
              style={{ width: 54, height: 44, border: 0, background: 'none' }}
              onChange={(e) => void patch({ bg_color: e.target.value })}
              aria-label="Color de fondo"
            />
            <span className="small muted">Marca y fondo</span>
          </div>
        </div>
      </section>

      <div className="section-title">Solo para ti</div>
      <p className="hint" style={{ margin: '0 2px 10px' }}>
        Enlaces privados que no ven las familias: contratos, modelo 130, seguros…
      </p>
      <div className="list">
        {house.admin_links.map((l) => (
          <a className="tile" key={l.id} href={l.url} target="_blank" rel="noreferrer">
            <span style={{ fontSize: 20 }}>🗂️</span>
            <span className="grow name truncate">{l.label}</span>
            <button
              className="btn ghost sm"
              onClick={(e) => {
                e.preventDefault()
                setEditLink(l)
              }}
            >
              ✎
            </button>
          </a>
        ))}
      </div>
      <button
        className="btn subtle block" style={{ marginTop: 12 }}
        onClick={() => setEditLink({ label: '', url: '' })}
      >
        ＋ Añadir enlace
      </button>

      <div className="section-title">Más</div>
      <div className="list">
        <Link className="tile" to="/documentos">
          <span style={{ fontSize: 20 }}>📄</span>
          <span className="grow name">Papeles de las familias</span>
          <span className="chev">›</span>
        </Link>
        <Link className="tile" to="/suscripcion">
          <span style={{ fontSize: 20 }}>💳</span>
          <span className="grow name">Suscripción</span>
          <span className="chev">›</span>
        </Link>
        <button className="tile" onClick={() => setExporting(true)}>
          <span style={{ fontSize: 20 }}>⬇️</span>
          <span className="grow name">Descargar todos los datos</span>
          <span className="chev">›</span>
        </button>
        {api().kind === 'demo' && (
          <button
            className="tile"
            onClick={async () => {
              await api().resetDemo?.()
              location.href = '/'
            }}
          >
            <span style={{ fontSize: 20 }}>♻️</span>
            <span className="grow name">Reiniciar datos de ejemplo</span>
          </button>
        )}
      </div>

      <button
        className="btn ghost block" style={{ marginTop: 18 }}
        onClick={async () => {
          await signOut()
          navigate('/')
        }}
      >
        Cerrar sesión ({profile?.full_name})
      </button>

      {exporting && <ExportSheet onClose={() => setExporting(false)} />}
      {cerrando && <CerrarCursoSheet onClose={() => setCerrando(false)} />}

      {editLink && (
        <Sheet title={editLink.id ? 'Editar enlace' : 'Nuevo enlace'} onClose={() => setEditLink(null)}>
          <div className="field">
            <label>Nombre</label>
            <input
              className="input" autoFocus value={editLink.label ?? ''}
              placeholder="Carpeta Drive · Contratos"
              onChange={(e) => setEditLink({ ...editLink, label: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Enlace</label>
            <input
              className="input" value={editLink.url ?? ''} placeholder="https://drive.google.com/…"
              onChange={(e) => setEditLink({ ...editLink, url: e.target.value })}
            />
          </div>
          <button
            className="btn block"
            onClick={() => {
              const links = editLink.id
                ? house.admin_links.map((l) =>
                    l.id === editLink.id ? ({ ...l, ...editLink } as AdminLink) : l,
                  )
                : [...house.admin_links, { ...editLink, id: uid('l') } as AdminLink]
              void patch({ admin_links: links })
              setEditLink(null)
            }}
          >
            Guardar
          </button>
          {editLink.id && (
            <button
              className="btn danger block" style={{ marginTop: 10 }}
              onClick={() => {
                void patch({ admin_links: house.admin_links.filter((l) => l.id !== editLink.id) })
                setEditLink(null)
              }}
            >
              Borrar
            </button>
          )}
        </Sheet>
      )}
    </Screen>
  )
}
