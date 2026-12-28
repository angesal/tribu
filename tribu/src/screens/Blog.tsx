import { useEffect, useMemo, useState } from 'react'
import { Screen } from '../components/AppShell'
import { Banner, Empty, Sheet, Spinner, useToast } from '../components/ui'
import { api } from '../lib/data'
import { useSession } from '../lib/session'
import type { Child, Post } from '../lib/types'
import { formatShortDate } from '../lib/utils'

export default function Blog() {
  const { isAdmin, house, profile } = useSession()
  const [posts, setPosts] = useState<Post[]>([])
  const [children, setChildren] = useState<Child[]>([])
  const [loading, setLoading] = useState(true)
  const [edit, setEdit] = useState<Partial<Post> | null>(null)
  const { toast, node } = useToast()

  async function load() {
    const [p, c] = await Promise.all([api().listPosts(), api().listChildren({ includeInactive: true })])
    setPosts(p)
    setChildren(c)
    setLoading(false)
  }

  useEffect(() => {
    void load()
  }, [])

  /**
   * Regla de privacidad: una familia ve SOLO los cursos en los que su peque
   * estuvo. Ni la historia anterior a su llegada, ni lo que pasa después de
   * irse. Con varios peques, vale la unión de sus ventanas.
   *
   * Esta misma regla está en la función `post_visible` de Postgres: si tocas
   * una, toca la otra. Aquí es para que la UI tenga sentido; allí es la que
   * de verdad protege los datos.
   */
  const mine = useMemo(
    () => children.filter((c) => profile?.child_ids.includes(c.id)),
    [children, profile],
  )

  const ventana = useMemo(() => {
    if (!mine.length) return null
    const desde = mine.map((c) => c.joined_school_year).sort()[0]
    const hasta = mine.some((c) => !c.left_school_year)
      ? null
      : mine.map((c) => c.left_school_year!).sort().reverse()[0]
    return { desde, hasta }
  }, [mine])

  const visible = posts.filter((p) => {
    if (isAdmin) return true
    if (!p.published) return false
    if (!mine.length) return false
    return mine.some(
      (c) =>
        p.school_year >= c.joined_school_year &&
        (!c.left_school_year || p.school_year <= c.left_school_year),
    )
  })

  async function save() {
    if (!edit?.title?.trim()) return
    await api().savePost(edit)
    setEdit(null)
    await load()
    toast('Publicado ✓')
  }

  if (loading) return <Screen title="Blog"><Spinner /></Screen>

  return (
    <Screen title="Blog" subtitle={house?.name}>
      {node}

      {house?.instagram_url && (
        <a href={house.instagram_url} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
          <Banner tone="info">
            <span>📸</span>
            <span>Síguenos también en Instagram ›</span>
          </Banner>
        </a>
      )}

      {!isAdmin && ventana && (
        <p className="hint" style={{ marginTop: 0 }}>
          {ventana.hasta
            ? `Ves las entradas de los cursos ${ventana.desde} a ${ventana.hasta}, mientras estuvisteis en la casa.`
            : `Ves las entradas desde el curso ${ventana.desde}, cuando entrasteis.`}
        </p>
      )}

      {visible.length === 0 && <Empty icon="📰">Todavía no hay entradas.</Empty>}

      {visible.map((p) => (
        <article className="card" key={p.id}>
          <div className="spread" style={{ marginBottom: 6 }}>
            <span className="small muted">
              {formatShortDate(p.published_at.slice(0, 10))} · curso {p.school_year}
            </span>
            {isAdmin && (
              <button className="btn ghost sm" onClick={() => setEdit(p)}>Editar</button>
            )}
          </div>
          <h2 style={{ fontSize: 17, marginBottom: 8 }}>
            {p.title} {!p.published && <span className="muted small">· borrador</span>}
          </h2>
          <p className="postbody" style={{ margin: 0 }}>{p.body}</p>
        </article>
      ))}

      {isAdmin && (
        <button
          className="fab"
          aria-label="Nueva entrada"
          onClick={() =>
            setEdit({
              title: '', body: '',
              school_year: house?.current_school_year ?? '',
              published: true,
            })
          }
        >
          ＋
        </button>
      )}

      {edit && (
        <Sheet title={edit.id ? 'Editar entrada' : 'Nueva entrada'} onClose={() => setEdit(null)}>
          <div className="field">
            <label>Título</label>
            <input
              className="input" autoFocus value={edit.title ?? ''}
              onChange={(e) => setEdit({ ...edit, title: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Texto</label>
            <textarea
              className="textarea" style={{ minHeight: 180 }} value={edit.body ?? ''}
              onChange={(e) => setEdit({ ...edit, body: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Curso</label>
            <input
              className="input" value={edit.school_year ?? ''}
              onChange={(e) => setEdit({ ...edit, school_year: e.target.value })}
            />
            <div className="hint">Las familias que entraron después no verán cursos anteriores.</div>
          </div>
          <div className="field">
            <label>Estado</label>
            <div className="choices">
              <button
                className="choice" data-tone="brand" aria-pressed={!edit.published}
                onClick={() => setEdit({ ...edit, published: false })}
              >Borrador</button>
              <button
                className="choice" data-tone="ok" aria-pressed={!!edit.published}
                onClick={() => setEdit({ ...edit, published: true })}
              >Publicada</button>
            </div>
          </div>
          <button className="btn block" onClick={() => void save()}>Guardar</button>
          {edit.id && (
            <button
              className="btn danger block" style={{ marginTop: 10 }}
              onClick={async () => {
                await api().deletePost(edit.id!)
                setEdit(null)
                await load()
              }}
            >
              Borrar entrada
            </button>
          )}
        </Sheet>
      )}
    </Screen>
  )
}
