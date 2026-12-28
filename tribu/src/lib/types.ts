/**
 * Modelo de datos de Tribu.
 *
 * Multi-tenant por `house_id` (cada "casa" = una madre de dia).
 * Todo lo que ve un usuario esta siempre acotado a su casa.
 */

export type Role = 'admin' | 'parent'

/** Escala de 3 niveles usada en dormir y comida. */
export type Level3 = 'nada' | 'poco' | 'bien'
/** Escala de 3 niveles usada en la caja (stock de material). */
export type Stock3 = 'nada' | 'poco' | 'mucho'

export interface House {
  id: string
  slug: string
  /** Nombre que sale en la cabecera. Ej: "La Tribu de Zurbano" */
  name: string
  /** Color de marca (hex). Tine cabecera, botones y acentos. */
  brand_color: string
  /** Color de fondo de la app (hex). */
  bg_color: string
  logo_url: string | null
  instagram_url: string | null
  /** Web publica de la casa (Carrd, Wix, lo que sea). La ven las familias. */
  website_url: string | null
  /** Frase corta bajo el titulo en la pantalla de inicio. */
  tagline: string | null
  /** Enlaces a Drive / documentacion interna. Solo visibles para el admin. */
  admin_links: AdminLink[]
  /** Curso escolar activo, ej "2026-2027". */
  current_school_year: string
  /** Estado de suscripcion (ver docs/MONETIZACION.md). */
  plan: 'trial' | 'active' | 'past_due' | 'canceled'
  trial_ends_at: string | null
}

export interface AdminLink {
  id: string
  label: string
  url: string
}

export interface Profile {
  id: string
  house_id: string
  role: Role
  full_name: string
  email: string
  phone: string | null
  avatar_url: string | null
  /** Solo para padres: ids de los ninos a los que tiene acceso. */
  child_ids: string[]
}

export interface Child {
  id: string
  house_id: string
  /** Nombre corto que se ve en las tarjetas. Ej: "Sofia J" */
  short_name: string
  full_name: string
  birthdate: string // YYYY-MM-DD
  photo_url: string | null
  allergies: string | null
  other_info: string | null
  /** Curso en el que entro. Controla que entradas del blog puede ver su familia. */
  joined_school_year: string
  /** Curso en el que se fue. null = sigue. Cierra la ventana del blog. */
  left_school_year: string | null
  active: boolean
  /** Nombre del contacto de emergencia + telefono (texto libre, se ve en el perfil). */
  emergency_contact: string | null
}

export interface DailyLog {
  id: string
  house_id: string
  child_id: string
  date: string // YYYY-MM-DD
  sleep: Level3 | null
  food: Level3 | null
  /** Caca: si / no. Mapea al icono del wc. */
  poo: boolean | null
  comment: string | null
  updated_at: string
  updated_by: string | null
}

export type SupplyItem = 'ropa' | 'panales' | 'toallitas' | string

export interface Supply {
  id: string
  house_id: string
  child_id: string
  item: SupplyItem
  label: string
  level: Stock3
  updated_at: string
}

export interface Post {
  id: string
  house_id: string
  title: string
  body: string
  /** Curso al que pertenece la entrada. Las familias no ven cursos anteriores al suyo. */
  school_year: string
  photo_url: string | null
  published_at: string
  /** Si es false solo lo ve el admin (borrador). */
  published: boolean
}

export type DocKind = 'contrato' | 'nota' | 'factura' | 'otro'
export type DocStatus = 'pendiente' | 'firmado' | 'informativo'

export interface Doc {
  id: string
  house_id: string
  /** null = documento de la casa, visible para todas las familias. */
  child_id: string | null
  kind: DocKind
  title: string
  description: string | null
  /** URL del fichero original (storage o enlace externo). */
  file_url: string | null
  /** URL del fichero firmado que sube la familia. */
  signed_file_url: string | null
  status: DocStatus
  created_at: string
}

export interface Session {
  profile: Profile
  house: House
}

/** Utilidad: etiquetas en castellano para la UI. */
export const LEVEL3_LABEL: Record<Level3, string> = {
  nada: 'Nada',
  poco: 'Poco',
  bien: 'Bien',
}

export const STOCK3_LABEL: Record<Stock3, string> = {
  nada: 'Nada',
  poco: 'Poco',
  mucho: 'Mucho',
}
