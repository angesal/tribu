import { api } from './data'
import type { Child, DailyLog, Doc, House, Post, Profile, Supply } from './types'
import { ageLabel, formatLongDate, formatShortDate, toISODate } from './utils'

/**
 * Exportación de datos.
 *
 * Dos razones para que esto exista:
 *  1. El RGPD da derecho a llevarse los datos (portabilidad, art. 20).
 *  2. Es el mejor argumento de confianza que tienes: nadie se queda
 *     atrapado en Tribu, y lo puede comprobar en dos toques.
 *
 * No hay endpoint especial: se reconstruye con las mismas llamadas que usa
 * la app, así que las políticas RLS filtran igual. Una familia solo puede
 * exportar lo de sus peques aunque toque el código.
 */

export interface ExportBundle {
  generado: string
  casa: Pick<House, 'name' | 'slug' | 'tagline' | 'current_school_year'>
  peques: Array<
    Child & {
      edad: string
      caja: Array<Pick<Supply, 'label' | 'level' | 'updated_at'>>
      dias: DailyLog[]
    }
  >
  familias?: Array<Pick<Profile, 'full_name' | 'email' | 'phone' | 'role' | 'child_ids'>>
  blog: Post[]
  papeles: Doc[]
}

export async function buildExport(opts: { isAdmin: boolean }): Promise<ExportBundle> {
  const session = await api().getSession()
  const mine = session?.profile.child_ids ?? []

  const [allChildren, supplies, posts, docs] = await Promise.all([
    api().listChildren({ includeInactive: true }),
    api().listSupplies(),
    api().listPosts(),
    api().listDocs(),
  ])

  // En producción esto ya lo hace RLS; filtramos igual para que el modo demo
  // se comporte como el real y para no depender de una sola capa.
  const children = opts.isAdmin ? allChildren : allChildren.filter((c) => mine.includes(c.id))

  const peques = await Promise.all(
    children.map(async (c) => ({
      ...c,
      edad: ageLabel(c.birthdate),
      caja: supplies
        .filter((s) => s.child_id === c.id)
        .map(({ label, level, updated_at }) => ({ label, level, updated_at })),
      dias: (await api().getChildLogs(c.id, 5000)).sort((a, b) => a.date.localeCompare(b.date)),
    })),
  )

  const house = session?.house
  const bundle: ExportBundle = {
    generado: new Date().toISOString(),
    casa: {
      name: house?.name ?? '',
      slug: house?.slug ?? '',
      tagline: house?.tagline ?? null,
      current_school_year: house?.current_school_year ?? '',
    },
    peques,
    blog: posts,
    papeles: opts.isAdmin
      ? docs
      : docs.filter((d) => d.child_id === null || mine.includes(d.child_id)),
  }

  if (opts.isAdmin) {
    const profiles = await api().listProfiles()
    bundle.familias = profiles.map(({ full_name, email, phone, role, child_ids }) => ({
      full_name, email, phone, role, child_ids,
    }))
  }

  return bundle
}

/* ------------------------------------------------------------------ */
/* Versión imprimible                                                  */
/* ------------------------------------------------------------------ */

function esc(s: unknown): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const NIVEL: Record<string, string> = { nada: 'Nada', poco: 'Poco', bien: 'Bien', mucho: 'Mucho' }

/**
 * Documento HTML autocontenido. Se abre en el navegador y desde ahí
 * «Imprimir → Guardar como PDF». Evita meter una librería de PDF de
 * 300 kB en el bundle para algo que se usa una vez al año.
 */
export function renderPrintable(b: ExportBundle, brand = '#8a6a52'): string {
  const dias = (c: ExportBundle['peques'][number]) =>
    c.dias.length === 0
      ? '<p class="muted">Sin días registrados.</p>'
      : `<table>
          <thead><tr><th>Día</th><th>Durmió</th><th>Comió</th><th>Caca</th><th>Comentario</th></tr></thead>
          <tbody>${c.dias
            .map(
              (l) => `<tr>
                <td class="nowrap">${esc(formatShortDate(l.date))}</td>
                <td>${esc(l.sleep ? NIVEL[l.sleep] : '—')}</td>
                <td>${esc(l.food ? NIVEL[l.food] : '—')}</td>
                <td>${l.poo === null ? '—' : l.poo ? 'Sí' : 'No'}</td>
                <td>${esc(l.comment ?? '')}</td>
              </tr>`,
            )
            .join('')}</tbody>
        </table>`

  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(b.casa.name)} · copia de los datos</title>
<style>
  :root { --brand: ${esc(brand)}; }
  * { box-sizing: border-box; }
  body { font-family: ui-rounded, -apple-system, "Segoe UI", Roboto, sans-serif;
         color: #2b2118; background: #fff; margin: 0; padding: 32px 24px; line-height: 1.5; }
  .wrap { max-width: 860px; margin: 0 auto; }
  h1 { font-size: 26px; margin: 0 0 4px; }
  h2 { font-size: 20px; margin: 36px 0 4px; padding-top: 18px; border-top: 2px solid var(--brand); }
  h3 { font-size: 15px; margin: 20px 0 6px; color: #6b5c50; text-transform: uppercase;
       letter-spacing: .06em; }
  .lede { color: #6b5c50; margin: 0 0 24px; }
  .muted { color: #9c8d81; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 14px; }
  th { text-align: left; background: #f6f1ec; padding: 7px 9px; font-size: 12.5px;
       text-transform: uppercase; letter-spacing: .04em; color: #6b5c50; }
  td { padding: 7px 9px; border-top: 1px solid #ece5de; vertical-align: top; }
  .nowrap { white-space: nowrap; }
  .meta { display: flex; flex-wrap: wrap; gap: 8px 18px; color: #6b5c50; font-size: 14px; }
  .box { background: #faf7f4; border-radius: 12px; padding: 12px 14px; margin-top: 10px; }
  .noprint { margin-bottom: 24px; }
  button { font: inherit; font-weight: 700; background: var(--brand); color: #fff; border: 0;
           border-radius: 999px; padding: 11px 20px; cursor: pointer; }
  footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #ece5de;
           color: #9c8d81; font-size: 12.5px; }
  @media print { .noprint { display: none; } body { padding: 0; } h2 { page-break-before: always; }
                 h2:first-of-type { page-break-before: auto; } tr { page-break-inside: avoid; } }
</style></head>
<body><div class="wrap">
  <div class="noprint"><button onclick="window.print()">Imprimir o guardar como PDF</button></div>

  <h1>${esc(b.casa.name)}</h1>
  <p class="lede">${esc(b.casa.tagline ?? '')}<br />
    Copia de los datos generada el ${esc(formatLongDate(toISODate(new Date(b.generado))))}.
    Curso ${esc(b.casa.current_school_year)}.</p>

  ${b.peques
    .map(
      (c) => `
    <h2>${esc(c.short_name)}</h2>
    <div class="meta">
      <span><b>${esc(c.full_name || c.short_name)}</b></span>
      <span>Nacimiento: ${esc(formatShortDate(c.birthdate))} (${esc(c.edad)})</span>
      <span>Desde el curso ${esc(c.joined_school_year)}</span>
      ${c.active ? '' : '<span>· de baja</span>'}
    </div>
    ${c.allergies ? `<div class="box"><b>Alergias o enfermedades:</b> ${esc(c.allergies)}</div>` : ''}
    ${c.other_info ? `<div class="box"><b>Otra información:</b> ${esc(c.other_info)}</div>` : ''}
    ${c.emergency_contact ? `<div class="box"><b>Contacto de emergencia:</b> ${esc(c.emergency_contact)}</div>` : ''}
    <h3>Su caja</h3>
    ${
      c.caja.length
        ? `<table><thead><tr><th>Artículo</th><th>Nivel</th><th>Actualizado</th></tr></thead><tbody>${c.caja
            .map(
              (s) =>
                `<tr><td>${esc(s.label)}</td><td>${esc(NIVEL[s.level] ?? s.level)}</td><td class="nowrap">${esc(
                  formatShortDate(String(s.updated_at).slice(0, 10)),
                )}</td></tr>`,
            )
            .join('')}</tbody></table>`
        : '<p class="muted">Sin artículos.</p>'
    }
    <h3>Día a día (${c.dias.length} ${c.dias.length === 1 ? 'día' : 'días'})</h3>
    ${dias(c)}
  `,
    )
    .join('')}

  ${
    b.blog.length
      ? `<h2>Blog</h2>${b.blog
          .map(
            (p) =>
              `<h3>${esc(p.title)} · ${esc(formatShortDate(p.published_at.slice(0, 10)))} · curso ${esc(
                p.school_year,
              )}</h3><p>${esc(p.body).replace(/\n/g, '<br />')}</p>`,
          )
          .join('')}`
      : ''
  }

  ${
    b.papeles.length
      ? `<h2>Papeles</h2><table><thead><tr><th>Documento</th><th>Tipo</th><th>Estado</th><th>Fecha</th></tr></thead><tbody>${b.papeles
          .map(
            (d) =>
              `<tr><td>${esc(d.title)}</td><td>${esc(d.kind)}</td><td>${esc(d.status)}</td><td class="nowrap">${esc(
                formatShortDate(d.created_at.slice(0, 10)),
              )}</td></tr>`,
          )
          .join('')}</tbody></table>`
      : ''
  }

  <footer>
    Generado por Tribu. Este documento contiene datos personales de menores:
    guárdalo en un sitio seguro y no lo compartas por canales abiertos.
  </footer>
</div></body></html>`
}

/* ------------------------------------------------------------------ */
/* Descargas                                                           */
/* ------------------------------------------------------------------ */

function download(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function filename(b: ExportBundle, ext: string): string {
  const slug = (b.casa.slug || b.casa.name || 'tribu')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
  return `tribu-${slug}-${toISODate()}.${ext}`
}

export function downloadJson(b: ExportBundle) {
  download(filename(b, 'json'), 'application/json', JSON.stringify(b, null, 2))
}

export function downloadPrintable(b: ExportBundle, brand?: string) {
  download(filename(b, 'html'), 'text/html', renderPrintable(b, brand))
}
