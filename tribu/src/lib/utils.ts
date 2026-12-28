/** Fecha local en formato YYYY-MM-DD (sin liarla con UTC). */
export function toISODate(d: Date = new Date()): string {
  const tz = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - tz).toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso + 'T12:00:00')
  d.setDate(d.getDate() + days)
  return toISODate(d)
}

const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']
const MONTHS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
]

export function formatLongDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00')
  return `${DAYS[d.getDay()]} ${d.getDate()} de ${MONTHS[d.getMonth()]}`
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00')
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`
}

export function relativeDay(iso: string, today = toISODate()): string {
  if (iso === today) return 'Hoy'
  if (iso === addDays(today, -1)) return 'Ayer'
  if (iso === addDays(today, 1)) return 'Mañana'
  return formatLongDate(iso)
}

/**
 * Curso escolar de una fecha. En España empieza en septiembre.
 * 2026-09-01 -> "2026-2027" ; 2026-06-01 -> "2025-2026"
 */
export function schoolYearOf(iso: string = toISODate()): string {
  const d = new Date(iso + 'T12:00:00')
  const y = d.getFullYear()
  return d.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`
}

/** Edad legible: "1 año y 2 meses", "8 meses". */
export function ageLabel(birthdate: string, today = toISODate()): string {
  const b = new Date(birthdate + 'T12:00:00')
  const t = new Date(today + 'T12:00:00')
  let months = (t.getFullYear() - b.getFullYear()) * 12 + (t.getMonth() - b.getMonth())
  if (t.getDate() < b.getDate()) months--
  if (months < 0) return 'por nacer'
  const y = Math.floor(months / 12)
  const m = months % 12
  if (y === 0) return m === 1 ? '1 mes' : `${m} meses`
  const yPart = y === 1 ? '1 año' : `${y} años`
  if (m === 0) return yPart
  return `${yPart} y ${m === 1 ? '1 mes' : `${m} meses`}`
}

export function initials(name: string): string {
  return name
    .replace(/\(.*?\)/g, ' ') // "Ángel (papá de Sofía)" -> "Ángel"
    .split(/\s+/)
    .filter((p) => /^[\p{L}]/u.test(p))
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`
}

/** Aclara/oscurece un hex. amount > 0 aclara. */
export function shade(hex: string, amount: number): string {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const num = parseInt(full, 16)
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  const r = clamp((num >> 16) + 255 * amount)
  const g = clamp(((num >> 8) & 0xff) + 255 * amount)
  const b = clamp((num & 0xff) + 255 * amount)
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
}

/** Blanco o negro segun contraste, para texto sobre el color de marca. */
export function readableOn(hex: string): string {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const num = parseInt(full, 16)
  const [r, g, b] = [(num >> 16) & 255, (num >> 8) & 255, num & 255]
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return lum > 0.62 ? '#2b2118' : '#ffffff'
}
