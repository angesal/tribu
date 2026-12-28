import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Screen } from '../components/AppShell'
import { ExportSheet } from '../components/ExportSheet'
import { Avatar } from '../components/ui'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import type { Child } from '../lib/types'
import { ageLabel } from '../lib/utils'

export default function Cuenta() {
  const { profile, house, signOut } = useSession()
  const navigate = useNavigate()
  const [children, setChildren] = useState<Child[]>([])
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    void api().listChildren().then(setChildren)
  }, [])

  const mine = children.filter((c) => profile?.child_ids.includes(c.id))

  return (
    <Screen title="Mi cuenta">
      <section className="card">
        <div className="card-head">
          <Avatar name={profile?.full_name ?? ''} url={profile?.avatar_url} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="truncate">{profile?.full_name}</h2>
            <div className="small muted truncate">{profile?.email}</div>
          </div>
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          Para cambiar tus datos o añadir a otro familiar, escríbele a {house?.name}.
        </p>
      </section>

      <div className="section-title">Mis peques</div>
      <div className="list">
        {mine.map((c) => (
          <Link className="tile" key={c.id} to={`/nino/${c.id}`}>
            <Avatar name={c.short_name} url={c.photo_url} />
            <span className="grow">
              <span className="name" style={{ display: 'block' }}>{c.short_name}</span>
              <span className="meta">{ageLabel(c.birthdate)}</span>
            </span>
            <span className="chev">›</span>
          </Link>
        ))}
        {mine.length === 0 && <p className="muted small">Sin peques vinculados todavía.</p>}
      </div>

      <div className="section-title">La casa</div>
      <div className="list">
        <Link className="tile" to="/documentos">
          <span style={{ fontSize: 20 }}>📄</span>
          <span className="grow name">Papeles y contratos</span>
          <span className="chev">›</span>
        </Link>
        <Link className="tile" to="/blog">
          <span style={{ fontSize: 20 }}>📰</span>
          <span className="grow name">Blog</span>
          <span className="chev">›</span>
        </Link>
        {house?.website_url && (
          <a className="tile" href={house.website_url} target="_blank" rel="noreferrer">
            <span style={{ fontSize: 20 }}>🏡</span>
            <span className="grow name">Nuestra web</span>
            <span className="chev">›</span>
          </a>
        )}
        {house?.instagram_url && (
          <a className="tile" href={house.instagram_url} target="_blank" rel="noreferrer">
            <span style={{ fontSize: 20 }}>📸</span>
            <span className="grow name">Instagram</span>
            <span className="chev">›</span>
          </a>
        )}
        <button className="tile" onClick={() => setExporting(true)}>
          <span style={{ fontSize: 20 }}>⬇️</span>
          <span className="grow">
            <span className="name" style={{ display: 'block' }}>Descargar nuestros datos</span>
            <span className="meta">El día a día de vuestros peques, para guardar</span>
          </span>
          <span className="chev">›</span>
        </button>
      </div>

      {exporting && <ExportSheet onClose={() => setExporting(false)} />}

      <p className="hint" style={{ marginTop: 20 }}>
        Añade Tribu a tu pantalla de inicio: en el navegador, «Compartir → Añadir a
        pantalla de inicio». Se abre como una app.
      </p>

      <button
        className="btn ghost block" style={{ marginTop: 14 }}
        onClick={async () => {
          await signOut()
          navigate('/')
        }}
      >
        Cerrar sesión
      </button>
    </Screen>
  )
}
