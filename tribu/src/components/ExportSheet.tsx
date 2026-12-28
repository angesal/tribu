import { useState } from 'react'
import { Sheet } from './ui'
import { useSession } from '../lib/session'
import { buildExport, downloadJson, downloadPrintable } from '../lib/export'

/**
 * Descarga de los datos. La madre de día se lleva todo; una familia se lleva
 * lo de sus peques. Lo que entra en el fichero lo decide RLS, no esta pantalla.
 */
export function ExportSheet({ onClose }: { onClose: () => void }) {
  const { isAdmin, house } = useSession()
  const [busy, setBusy] = useState<'json' | 'print' | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(kind: 'json' | 'print') {
    setBusy(kind)
    setError(null)
    try {
      const bundle = await buildExport({ isAdmin })
      if (kind === 'json') downloadJson(bundle)
      else downloadPrintable(bundle, house?.brand_color)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido preparar la descarga')
    } finally {
      setBusy(null)
    }
  }

  return (
    <Sheet title="Descargar los datos" onClose={onClose}>
      <p className="muted small" style={{ marginTop: 0 }}>
        {isAdmin
          ? 'Todo lo de tu casa: peques, día a día, cajas, blog, papeles y familias.'
          : 'Todo lo de vuestros peques: su ficha, su día a día y sus papeles.'}
      </p>

      <button
        className="btn block"
        disabled={busy !== null}
        onClick={() => void run('print')}
      >
        {busy === 'print' ? 'Preparando…' : '📄 Versión para leer o imprimir'}
      </button>
      <p className="hint" style={{ marginTop: 6 }}>
        Se descarga una página que puedes abrir y, desde el navegador,
        «Imprimir → Guardar como PDF». Es la que querrás guardar de recuerdo
        al acabar el curso.
      </p>

      <button
        className="btn ghost block"
        style={{ marginTop: 14 }}
        disabled={busy !== null}
        onClick={() => void run('json')}
      >
        {busy === 'json' ? 'Preparando…' : '{ } Copia completa (JSON)'}
      </button>
      <p className="hint" style={{ marginTop: 6 }}>
        El fichero técnico, por si algún día quieres llevarte los datos a otro
        sitio. Nadie se queda atrapado aquí.
      </p>

      {error && (
        <div className="banner" data-tone="bad" style={{ marginTop: 14 }}>
          <span>⚠︎</span>
          <span>{error}</span>
        </div>
      )}

      <p className="hint" style={{ marginTop: 18 }}>
        El fichero lleva datos personales de menores. Guárdalo en un sitio
        seguro y no lo mandes por canales abiertos.
      </p>
    </Sheet>
  )
}
