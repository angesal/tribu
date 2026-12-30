import { useEffect, useState } from 'react'
import { Screen } from '../components/AppShell'
import { Empty, Pill, Sheet, Spinner, useToast } from '../components/ui'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import type { Child, Doc, DocKind } from '../lib/types'
import { formatShortDate } from '../lib/utils'

const KIND_LABEL: Record<DocKind, string> = {
  contrato: 'Contrato',
  nota: 'Nota',
  factura: 'Factura',
  otro: 'Otro',
}

export default function Documentos() {
  const { isAdmin, profile } = useSession()
  const [docs, setDocs] = useState<Doc[]>([])
  const [children, setChildren] = useState<Child[]>([])
  const [loading, setLoading] = useState(true)
  const [edit, setEdit] = useState<Partial<Doc> | null>(null)
  const [signing, setSigning] = useState<Doc | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast, node } = useToast()

  async function load() {
    const [d, c] = await Promise.all([
      api().listDocs(),
      api().listChildren({ includeInactive: true }),
    ])
    setDocs(d)
    setChildren(c)
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [])

  const visible = docs.filter(
    (d) => isAdmin || d.child_id === null || profile?.child_ids.includes(d.child_id),
  )
  const pendientes = visible.filter((d) => d.status === 'pendiente')
  const resto = visible.filter((d) => d.status !== 'pendiente')

  async function save() {
    if (!edit?.title?.trim()) return
    setError(null)
    try {
      if (edit.status === 'pendiente' && !edit.child_id && !edit.signed_file_url) {
        // Cada familia firma lo suyo: un documento por peque en activo.
        // (Una familia no puede modificar un documento común.)
        const activos = children.filter((c) => !c.left_school_year)
        if (!activos.length) throw new Error('No hay peques en activo.')
        const [primero, ...otros] = activos
        const copia: Partial<Doc> = { ...edit }
        delete copia.id
        delete copia.created_at
        await api().saveDoc({ ...edit, child_id: primero.id })
        for (const c of otros) await api().saveDoc({ ...copia, child_id: c.id })
      } else {
        await api().saveDoc(edit)
      }
      setEdit(null)
      toast('Guardado ✓')
    } catch (e) {
      setError(`No se ha podido guardar: ${e instanceof Error ? e.message : String(e)}`)
    }
    await load()
  }

  async function markSigned(file?: File) {
    if (!signing || !file) return
    setUploading(true)
    try {
      const ref = await api().uploadFile('papeles', `${signing.id}/firmado-${file.name}`, file)
      await api().saveDoc({ id: signing.id, status: 'firmado', signed_file_url: ref })
      setSigning(null)
      await load()
      toast('¡Gracias! Firmado ✓')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se ha podido subir')
    } finally {
      setUploading(false)
    }
  }

  /** Sube el documento original (solo admin) desde la ficha de edición. */
  async function attach(file?: File) {
    if (!file || !edit) return
    setUploading(true)
    try {
      const id = edit.id ?? `nuevo-${Date.now()}`
      const ref = await api().uploadFile('papeles', `${id}/${file.name}`, file)
      setEdit({ ...edit, file_url: ref })
      toast('Fichero adjuntado ✓')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'No se ha podido subir')
    } finally {
      setUploading(false)
    }
  }

  if (loading) return <Screen title="Papeles"><Spinner /></Screen>

  return (
    <Screen title="Papeles" subtitle="Contratos, notas y autorizaciones">
      {node}
      {error && (
        <div className="saved" role="alert" style={{ zIndex: 100, width: '90%', maxWidth: 420 }} onClick={() => setError(null)}>
          ⚠️ {error} (toca para cerrar)
        </div>
      )}

      {pendientes.length > 0 && (
        <>
          <div className="section-title">Te faltan por firmar</div>
          {pendientes.map((d) => (
            <DocCard
              key={d.id} doc={d} children={children} isAdmin={isAdmin}
              onEdit={() => setEdit(d)} onSign={() => setSigning(d)}
            />
          ))}
        </>
      )}

      <div className="section-title">Todo</div>
      {resto.length === 0 && pendientes.length === 0 && (
        <Empty icon="📄">Todavía no hay documentos.</Empty>
      )}
      {resto.map((d) => (
        <DocCard
          key={d.id} doc={d} children={children} isAdmin={isAdmin}
          onEdit={() => setEdit(d)} onSign={() => setSigning(d)}
        />
      ))}

      {isAdmin && (
        <button
          className="fab" aria-label="Nuevo documento"
          onClick={() => setEdit({ title: '', kind: 'nota', status: 'informativo', child_id: null })}
        >＋</button>
      )}

      {edit && (
        <Sheet title={edit.id ? 'Editar documento' : 'Nuevo documento'} onClose={() => setEdit(null)}>
          <div className="field">
            <label>Título</label>
            <input
              className="input" autoFocus value={edit.title ?? ''}
              onChange={(e) => setEdit({ ...edit, title: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Descripción</label>
            <textarea
              className="textarea" value={edit.description ?? ''}
              onChange={(e) => setEdit({ ...edit, description: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Enlace al documento (Drive, PDF…)</label>
            <input
              className="input" placeholder="https://…" value={edit.file_url ?? ''}
              onChange={(e) => setEdit({ ...edit, file_url: e.target.value })}
            />
            <div className="hint">O sube el fichero directamente:</div>
            <input
              className="input" type="file" accept="image/*,application/pdf"
              disabled={uploading}
              style={{ marginTop: 6 }}
              onChange={(e) => void attach(e.target.files?.[0])}
            />
          </div>
          <div className="field">
            <label>Tipo</label>
            <select
              className="input" value={edit.kind ?? 'nota'}
              onChange={(e) => setEdit({ ...edit, kind: e.target.value as DocKind })}
            >
              {Object.entries(KIND_LABEL).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>¿Para quién?</label>
            <select
              className="input" value={edit.child_id ?? ''}
              onChange={(e) => setEdit({ ...edit, child_id: e.target.value || null })}
            >
              <option value="">Todas las familias</option>
              {children.map((c) => (
                <option key={c.id} value={c.id}>{c.short_name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>¿Hay que firmarlo?</label>
            <div className="choices">
              <button
                className="choice" data-tone="brand" aria-pressed={edit.status === 'informativo'}
                onClick={() => setEdit({ ...edit, status: 'informativo' })}
              >Solo leer</button>
              <button
                className="choice" data-tone="warn" aria-pressed={edit.status === 'pendiente'}
                onClick={() => setEdit({ ...edit, status: 'pendiente' })}
              >Pedir firma</button>
            </div>
          </div>
          {edit.status === 'pendiente' && !edit.child_id && (
            <p className="hint">Se creará una copia para cada peque, para que cada familia firme la suya.</p>
          )}
          <button className="btn block" onClick={() => void save()}>Guardar</button>
          {edit.id && (
            <button
              className="btn danger block" style={{ marginTop: 10 }}
              onClick={async () => {
                await api().deleteDoc(edit.id!)
                setEdit(null)
                await load()
              }}
            >Borrar</button>
          )}
        </Sheet>
      )}

      {signing && (
        <Sheet title="Subir firmado" onClose={() => setSigning(null)}>
          <p className="muted small" style={{ marginTop: 0 }}>
            Descarga el documento, fírmalo (a mano o digitalmente) y sube aquí la
            foto o el PDF.
          </p>
          <div className="field">
            <label>Archivo firmado</label>
            <input
              className="input" type="file" accept="image/*,application/pdf"
              capture={undefined}
              disabled={uploading}
              onChange={(e) => void markSigned(e.target.files?.[0])}
            />
            <div className="hint">
              {uploading
                ? 'Subiendo…'
                : api().kind === 'demo'
                  ? 'En esta demo no se sube nada a ningún servidor: solo se marca como firmado.'
                  : 'Vale una foto del papel firmado. Solo lo ve tu madre de día.'}
            </div>
          </div>
        </Sheet>
      )}
    </Screen>
  )
}

/**
 * Abre un fichero. Los que están en Storage necesitan una URL firmada, que es
 * asíncrona: abrimos la pestaña antes para que el navegador no la bloquee.
 */
function OpenFile({ refPath, label }: { refPath: string; label: string }) {
  return (
    <button
      className="btn ghost sm"
      onClick={async () => {
        const w = window.open('', '_blank')
        const url = await api().fileUrl(refPath)
        if (!url) {
          w?.close()
          alert('No hemos podido abrir el fichero.')
          return
        }
        if (w) w.location.href = url
        else window.location.href = url
      }}
    >
      {label}
    </button>
  )
}

function DocCard({
  doc, children, isAdmin, onEdit, onSign,
}: {
  doc: Doc
  children: Child[]
  isAdmin: boolean
  onEdit: () => void
  onSign: () => void
}) {
  const child = children.find((c) => c.id === doc.child_id)
  return (
    <section className="card">
      <div className="spread" style={{ marginBottom: 6 }}>
        <span className="inline">
          <Pill tone="mute">{KIND_LABEL[doc.kind]}</Pill>
          {doc.status === 'pendiente' && <Pill tone="warn">Sin firmar</Pill>}
          {doc.status === 'firmado' && <Pill tone="ok">Firmado</Pill>}
        </span>
        <span className="small muted">{formatShortDate(doc.created_at.slice(0, 10))}</span>
      </div>
      <h2 style={{ fontSize: 16, marginBottom: 4 }}>{doc.title}</h2>
      <div className="small muted" style={{ marginBottom: 8 }}>
        {child ? child.short_name : 'Para todas las familias'}
      </div>
      {doc.description && <p className="postbody" style={{ marginTop: 0 }}>{doc.description}</p>}
      <div className="inline" style={{ marginTop: 10 }}>
        {doc.file_url && <OpenFile refPath={doc.file_url} label="Abrir" />}
        {doc.signed_file_url && isAdmin && (
          <OpenFile refPath={doc.signed_file_url} label="Ver firmado" />
        )}
        {!isAdmin && doc.status === 'pendiente' && doc.child_id && (
          <button className="btn sm" onClick={onSign}>Subir firmado</button>
        )}
        {isAdmin && <button className="btn ghost sm" onClick={onEdit}>Editar</button>}
        {!isAdmin && doc.status === 'pendiente' && !doc.child_id && (
          <span className="small muted">Pide a tu madre de día que te lo envíe para firmar.</span>
        )}
      </div>
    </section>
  )
}
