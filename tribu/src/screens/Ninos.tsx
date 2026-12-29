import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Screen } from '../components/AppShell'
import { Avatar, Banner, Pill, Sheet, Spinner, useToast } from '../components/ui'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import type { Child, Profile } from '../lib/types'
import { ageLabel, schoolYearOf, toISODate } from '../lib/utils'

const MAX_CHILDREN = 4

/** Dirección donde vive la app, para dársela a las familias. */
function appUrl(): string {
  return window.location.host.replace(/^www\./, '')
}

function inviteMessage(house: string | undefined, email: string): string {
  return (
    `¡Hola! Soy ${house ?? 'tu casa de crianza'}. A partir de ahora os cuento ` +
    `cómo va el día de vuestro peque por aquí:\n\n` +
    `👉 https://${appUrl()}\n\n` +
    `Entrad con este correo: ${email}\n` +
    `Os llegará un enlace al email para entrar, no hay que recordar ninguna ` +
    `contraseña. Luego podéis añadirlo a la pantalla de inicio del móvil y se ` +
    `abre como una app.`
  )
}

export default function Ninos() {
  const { house } = useSession()
  const [children, setChildren] = useState<Child[]>([])
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [editChild, setEditChild] = useState<Partial<Child> | null>(null)
  const [editParent, setEditParent] = useState<Partial<Profile> | null>(null)
  const [borrando, setBorrando] = useState<string | null>(null)
  const [confirmaNombre, setConfirmaNombre] = useState('')
  const { toast, node } = useToast()

  async function load() {
    const [c, p] = await Promise.all([
      api().listChildren({ includeInactive: true }),
      api().listProfiles(),
    ])
    setChildren(c)
    setProfiles(p)
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [])

  const active = children.filter((c) => c.active)
  const parents = profiles.filter((p) => p.role === 'parent')

  async function saveChild() {
    if (!editChild?.short_name?.trim()) return
    await api().saveChild(editChild)
    setEditChild(null)
    await load()
    toast('Guardado ✓')
  }

  async function saveParent() {
    if (!editParent?.full_name?.trim() || !editParent?.email?.trim()) return
    await api().saveProfile({ ...editParent, role: 'parent' })
    setEditParent(null)
    await load()
    toast('Guardado ✓')
  }

  if (loading) return <Screen title="Peques"><Spinner /></Screen>

  return (
    <Screen title="Peques y familias">
      {node}

      {active.length >= MAX_CHILDREN && (
        <Banner tone="info">
          <span>🏡</span>
          <span>
            Tienes {active.length} plazas ocupadas de {MAX_CHILDREN}, que es lo habitual
            en una casa de crianza. Si necesitas más, avísanos y lo ampliamos.
          </span>
        </Banner>
      )}

      <div className="section-title">Peques ({active.length}/{MAX_CHILDREN})</div>
      <div className="list">
        {children.map((c) => (
          <div className="tile" key={c.id} style={{ gap: 10 }}>
            <Avatar name={c.short_name} url={c.photo_url} />
            <button
              className="grow"
              style={{ background: 'none', border: 0, textAlign: 'left', padding: 0 }}
              onClick={() => setEditChild(c)}
            >
              <span className="name truncate" style={{ display: 'block' }}>
                {c.short_name} {!c.active && <span className="muted small">· baja</span>}
              </span>
              <span className="meta">
                {ageLabel(c.birthdate)} · {c.joined_school_year}
                {c.left_school_year ? ` → ${c.left_school_year}` : ' → sigue'}
              </span>
            </button>
            <Link className="btn ghost sm" to={`/nino/${c.id}`}>Ficha</Link>
          </div>
        ))}
      </div>
      <button
        className="btn subtle block"
        style={{ marginTop: 12 }}
        onClick={() =>
          setEditChild({
            short_name: '', full_name: '', birthdate: toISODate(),
            joined_school_year: house?.current_school_year ?? schoolYearOf(),
            active: true,
          })
        }
      >
        ＋ Dar de alta a un peque
      </button>

      <div className="section-title">Familias</div>
      <div className="list">
        {parents.map((p) => {
          const pending = p.id.startsWith('invite:')
          return (
            <button className="tile" key={p.id} onClick={() => setEditParent(p)}>
              <Avatar name={p.full_name} size="sm" />
              <span className="grow">
                <span className="name truncate" style={{ display: 'block' }}>
                  {p.full_name.replace(' (pendiente)', '')}
                </span>
                <span className="meta truncate">
                  {p.email} ·{' '}
                  {p.child_ids
                    .map((id) => children.find((c) => c.id === id)?.short_name)
                    .filter(Boolean)
                    .join(', ') || 'sin peque asignado'}
                </span>
              </span>
              {pending && <Pill tone="warn">Sin entrar</Pill>}
              <span className="chev">›</span>
            </button>
          )
        })}
      </div>
      <button
        className="btn subtle block"
        style={{ marginTop: 12 }}
        onClick={() => setEditParent({ full_name: '', email: '', phone: '', child_ids: [] })}
      >
        ＋ Invitar a una familia
      </button>

      {editChild && (
        <Sheet
          title={editChild.id ? 'Editar peque' : 'Nuevo peque'}
          onClose={() => setEditChild(null)}
        >
          <div className="field">
            <label>Nombre corto (el que se ve en las tarjetas)</label>
            <input
              className="input" autoFocus placeholder="Sofía J"
              value={editChild.short_name ?? ''}
              onChange={(e) => setEditChild({ ...editChild, short_name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Nombre completo</label>
            <input
              className="input" placeholder="Sofía Joy Ruiz Golding"
              value={editChild.full_name ?? ''}
              onChange={(e) => setEditChild({ ...editChild, full_name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Fecha de nacimiento</label>
            <input
              className="input" type="date"
              value={editChild.birthdate ?? ''}
              onChange={(e) => setEditChild({ ...editChild, birthdate: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Alergias o enfermedades</label>
            <textarea
              className="textarea" placeholder="Ninguna conocida"
              value={editChild.allergies ?? ''}
              onChange={(e) => setEditChild({ ...editChild, allergies: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Otra información</label>
            <textarea
              className="textarea" placeholder="Rutinas, manías, objeto de apego…"
              value={editChild.other_info ?? ''}
              onChange={(e) => setEditChild({ ...editChild, other_info: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Contacto de emergencia</label>
            <input
              className="input" placeholder="Abuela Carmen · 600 111 222"
              value={editChild.emergency_contact ?? ''}
              onChange={(e) => setEditChild({ ...editChild, emergency_contact: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Curso de entrada</label>
            <input
              className="input" placeholder="2026-2027"
              value={editChild.joined_school_year ?? ''}
              onChange={(e) => setEditChild({ ...editChild, joined_school_year: e.target.value })}
            />
            <div className="hint">
              Su familia no verá entradas del blog de cursos anteriores a este.
            </div>
          </div>
          <button className="btn block" onClick={() => void saveChild()}>Guardar</button>

          {editChild.id && (
            <>
              <button
                className="btn ghost block"
                style={{ marginTop: 10 }}
                onClick={async () => {
                  await api().setChildActive(editChild.id!, !editChild.active)
                  setEditChild(null)
                  await load()
                }}
              >
                {editChild.active ? 'Dar de baja' : 'Reactivar'}
              </button>
              <p className="hint">
                Dar de baja lo quita del día a día pero <b>conserva su historial</b>,
                y su familia lo sigue viendo para descargarlo. Es lo que quieres
                cuando un peque se va.
              </p>

              <div className="divider" />

              {borrando !== editChild.id ? (
                <button
                  className="btn danger block"
                  onClick={() => {
                    setBorrando(editChild.id!)
                    setConfirmaNombre('')
                  }}
                >
                  Borrar definitivamente
                </button>
              ) : (
                <div className="card flat" style={{ borderColor: 'var(--bad)' }}>
                  <h3 style={{ fontSize: 15, marginBottom: 6, color: 'var(--bad)' }}>
                    Esto no se puede deshacer
                  </h3>
                  <p className="small" style={{ marginTop: 0 }}>
                    Se borra <b>{editChild.short_name}</b> y todo su rastro: su ficha,
                    todos sus días registrados, su caja y sus papeles. Su familia
                    dejará de ver nada. No hay forma de recuperarlo.
                  </p>
                  <p className="small muted">
                    Si lo que pasa es que se va de la casa, usa <b>Dar de baja</b>.
                    Si es un peque creado por error, sigue.
                  </p>
                  <div className="field">
                    <label>Escribe «{editChild.short_name}» para confirmar</label>
                    <input
                      className="input" autoFocus value={confirmaNombre}
                      onChange={(e) => setConfirmaNombre(e.target.value)}
                    />
                  </div>
                  <button
                    className="btn danger block"
                    disabled={confirmaNombre.trim() !== editChild.short_name}
                    onClick={async () => {
                      await api().deleteChild(editChild.id!)
                      setBorrando(null)
                      setEditChild(null)
                      await load()
                      toast('Borrado')
                    }}
                  >
                    Borrar {editChild.short_name} para siempre
                  </button>
                  <button
                    className="btn ghost block" style={{ marginTop: 8 }}
                    onClick={() => setBorrando(null)}
                  >
                    Mejor no
                  </button>
                </div>
              )}
            </>
          )}
        </Sheet>
      )}

      {editParent && (
        <Sheet
          title={editParent.id ? 'Editar familia' : 'Invitar familia'}
          onClose={() => setEditParent(null)}
        >
          <div className="field">
            <label>Nombre</label>
            <input
              className="input" autoFocus placeholder="Ángel (papá de Sofía)"
              value={editParent.full_name ?? ''}
              onChange={(e) => setEditParent({ ...editParent, full_name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input
              className="input" type="email" placeholder="familia@ejemplo.com"
              value={editParent.email ?? ''}
              onChange={(e) => setEditParent({ ...editParent, email: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Teléfono</label>
            <input
              className="input" type="tel" placeholder="600 000 000"
              value={editParent.phone ?? ''}
              onChange={(e) => setEditParent({ ...editParent, phone: e.target.value })}
            />
          </div>
          <div className="field">
            <label>¿A qué peques tiene acceso?</label>
            <div className="stack">
              {children.filter((c) => c.active).map((c) => {
                const on = editParent.child_ids?.includes(c.id) ?? false
                return (
                  <button
                    key={c.id}
                    className="tile"
                    style={{ boxShadow: 'none', border: `1.5px solid ${on ? 'var(--brand)' : 'var(--line)'}` }}
                    onClick={() =>
                      setEditParent({
                        ...editParent,
                        child_ids: on
                          ? editParent.child_ids!.filter((x) => x !== c.id)
                          : [...(editParent.child_ids ?? []), c.id],
                      })
                    }
                  >
                    <Avatar name={c.short_name} size="sm" />
                    <span className="grow name">{c.short_name}</span>
                    <span>{on ? '✓' : ''}</span>
                  </button>
                )
              })}
            </div>
          </div>
          <button className="btn block" onClick={() => void saveParent()}>Guardar</button>

          <div className="card flat" style={{ marginTop: 16 }}>
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>Cómo entra la familia</h3>
            <p className="small muted" style={{ marginTop: 0 }}>
              No tienes que enviarles nada desde aquí. Entran solos en{' '}
              <b>{appUrl()}</b> con <b>{editParent.email || 'su correo'}</b> y la app
              les manda un enlace de acceso. Sin contraseña.
            </p>
            <button
              className="btn subtle block sm"
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(inviteMessage(house?.name, editParent.email ?? ''))
                  .then(() => toast('Mensaje copiado ✓'))
                  .catch(() => toast('Cópialo a mano, no me deja'))
              }}
            >
              📋 Copiar mensaje para WhatsApp
            </button>
          </div>

          {editParent.id && (
            <button
              className="btn danger block"
              style={{ marginTop: 10 }}
              onClick={async () => {
                await api().removeProfile(editParent.id!)
                setEditParent(null)
                await load()
              }}
            >
              Quitar acceso
            </button>
          )}
        </Sheet>
      )}
    </Screen>
  )
}
