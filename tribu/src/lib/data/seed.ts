import type { Child, DailyLog, Doc, House, Post, Profile, Supply } from '../types'
import { addDays, schoolYearOf, toISODate } from '../utils'

/**
 * Datos de ejemplo para el modo demo.
 * Piloto: La Tribu de Zurbano (Nebai, Chamberi, Madrid).
 * Los ninos son ficticios salvo los nombres de pila usados en las capturas.
 */

const TODAY = toISODate()
const SY = schoolYearOf(TODAY)
const PREV_SY = `${Number(SY.slice(0, 4)) - 1}-${Number(SY.slice(0, 4))}`

export const HOUSE: House = {
  id: 'house_tribu',
  slug: 'la-tribu-de-zurbano',
  name: 'La Tribu de Zurbano',
  brand_color: '#8a6a52',
  bg_color: '#faf7f4',
  logo_url: null,
  instagram_url: 'https://instagram.com/la_tribu_de_zurbano',
  website_url: 'https://latribudezurbano.carrd.co/',
  tagline: 'Un hogar en Chamberí · 0-3 años',
  admin_links: [
    { id: 'l1', label: 'Drive · Contratos de plaza', url: 'https://drive.google.com/' },
    { id: 'l2', label: 'Drive · Modelo 130 trimestral', url: 'https://drive.google.com/' },
    { id: 'l3', label: 'Seguro de responsabilidad civil', url: 'https://drive.google.com/' },
    { id: 'l4', label: 'Certificados: manipulador, primeros auxilios', url: 'https://drive.google.com/' },
  ],
  current_school_year: SY,
  plan: 'trial',
  trial_ends_at: addDays(TODAY, 30),
}

export const CHILDREN: Child[] = [
  {
    id: 'c_sofia', house_id: HOUSE.id, short_name: 'Sofía J',
    full_name: 'Sofía Joy Ruiz Golding', birthdate: '2025-08-07', photo_url: null,
    allergies: 'Ninguna conocida. Evitar frutos secos enteros por atragantamiento.',
    other_info: 'Duerme con su muselina verde. Le encanta el rincón de lectura.',
    joined_school_year: SY, left_school_year: null, active: true,
    emergency_contact: 'Abuela Carmen · 600 111 222',
  },
  {
    id: 'c_valentina', house_id: HOUSE.id, short_name: 'Valentina C',
    full_name: 'Valentina Cortés Ibáñez', birthdate: '2025-03-19', photo_url: null,
    allergies: 'Alergia a la proteína de la leche de vaca (APLV). Leche de fórmula especial en su mochila.',
    other_info: 'Está empezando a andar. Siesta larga después de comer.',
    joined_school_year: PREV_SY, left_school_year: null, active: true,
    emergency_contact: 'Tío Javier · 600 333 444',
  },
  {
    id: 'c_mateo', house_id: HOUSE.id, short_name: 'Mateo R',
    full_name: 'Mateo Rodríguez Peña', birthdate: '2024-11-02', photo_url: null,
    allergies: null,
    other_info: 'Usa gafas para el sol. Muy buen comedor.',
    joined_school_year: SY, left_school_year: null, active: true,
    emergency_contact: 'Abuelo Luis · 600 555 666',
  },
  {
    id: 'c_nora', house_id: HOUSE.id, short_name: 'Nora B',
    full_name: 'Nora Bermúdez Salas', birthdate: '2025-05-28', photo_url: null,
    allergies: 'Dermatitis atópica. Crema hidratante después del cambio.',
    other_info: 'Se queda más tranquila si se le canta antes de la siesta.',
    joined_school_year: SY, left_school_year: null, active: true,
    emergency_contact: 'Vecina Marta · 600 777 888',
  },
  {
    id: 'c_leo', house_id: HOUSE.id, short_name: 'Leo M',
    full_name: 'Leo Martín Aguado', birthdate: '2023-10-14', photo_url: null,
    allergies: null,
    other_info: 'Pasó a la escuela infantil al cumplir los 3.',
    joined_school_year: PREV_SY, left_school_year: PREV_SY, active: false,
    emergency_contact: null,
  },
]

export const PROFILES: Profile[] = [
  {
    id: 'p_nebai', house_id: HOUSE.id, role: 'admin', full_name: 'Nebaí',
    email: 'nebai@latribudezurbano.es', phone: '600 000 000',
    avatar_url: null, child_ids: [],
  },
  {
    id: 'p_angel', house_id: HOUSE.id, role: 'parent', full_name: 'Ángel (papá de Sofía)',
    email: 'angel@ejemplo.com', phone: '611 111 111',
    avatar_url: null, child_ids: ['c_sofia'],
  },
  {
    id: 'p_laura', house_id: HOUSE.id, role: 'parent', full_name: 'Laura (mamá de Valentina)',
    email: 'laura@ejemplo.com', phone: '622 222 222',
    avatar_url: null, child_ids: ['c_valentina'],
  },
  {
    id: 'p_carlos', house_id: HOUSE.id, role: 'parent', full_name: 'Carlos (papá de Mateo y Nora)',
    email: 'carlos@ejemplo.com', phone: '633 333 333',
    avatar_url: null, child_ids: ['c_mateo', 'c_nora'],
  },
  {
    id: 'p_marta', house_id: HOUSE.id, role: 'parent', full_name: 'Marta (mamá de Leo, ya no viene)',
    email: 'marta@ejemplo.com', phone: '644 444 444',
    avatar_url: null, child_ids: ['c_leo'],
  },
]

export const SUPPLIES: Supply[] = [
  { id: 's1', house_id: HOUSE.id, child_id: 'c_sofia', item: 'ropa', label: 'Ropa de cambio', level: 'mucho', updated_at: addDays(TODAY, -7) },
  { id: 's2', house_id: HOUSE.id, child_id: 'c_sofia', item: 'panales', label: 'Pañales', level: 'poco', updated_at: addDays(TODAY, -2) },
  { id: 's3', house_id: HOUSE.id, child_id: 'c_sofia', item: 'toallitas', label: 'Toallitas', level: 'mucho', updated_at: addDays(TODAY, -20) },
  { id: 's4', house_id: HOUSE.id, child_id: 'c_valentina', item: 'ropa', label: 'Ropa de cambio', level: 'nada', updated_at: addDays(TODAY, -1) },
  { id: 's5', house_id: HOUSE.id, child_id: 'c_valentina', item: 'panales', label: 'Pañales', level: 'mucho', updated_at: addDays(TODAY, -5) },
  { id: 's6', house_id: HOUSE.id, child_id: 'c_valentina', item: 'toallitas', label: 'Toallitas', level: 'poco', updated_at: addDays(TODAY, -3) },
  { id: 's7', house_id: HOUSE.id, child_id: 'c_mateo', item: 'ropa', label: 'Ropa de cambio', level: 'mucho', updated_at: addDays(TODAY, -10) },
  { id: 's8', house_id: HOUSE.id, child_id: 'c_mateo', item: 'panales', label: 'Pañales', level: 'mucho', updated_at: addDays(TODAY, -4) },
  { id: 's9', house_id: HOUSE.id, child_id: 'c_mateo', item: 'toallitas', label: 'Toallitas', level: 'mucho', updated_at: addDays(TODAY, -4) },
  { id: 's10', house_id: HOUSE.id, child_id: 'c_nora', item: 'ropa', label: 'Ropa de cambio', level: 'poco', updated_at: addDays(TODAY, -6) },
  { id: 's11', house_id: HOUSE.id, child_id: 'c_nora', item: 'panales', label: 'Pañales', level: 'mucho', updated_at: addDays(TODAY, -6) },
  { id: 's12', house_id: HOUSE.id, child_id: 'c_nora', item: 'toallitas', label: 'Toallitas', level: 'mucho', updated_at: addDays(TODAY, -6) },
]

function log(
  id: string, child: string, date: string,
  sleep: DailyLog['sleep'], food: DailyLog['food'], poo: boolean | null, comment: string | null,
): DailyLog {
  return {
    id, house_id: HOUSE.id, child_id: child, date,
    sleep, food, poo, comment,
    updated_at: `${date}T16:30:00.000Z`, updated_by: 'p_nebai',
  }
}

export const LOGS: DailyLog[] = [
  log('lg1', 'c_sofia', addDays(TODAY, -1), 'bien', 'poco', true, 'Ha estado muy participativa en el círculo de la mañana. La merienda casi entera.'),
  log('lg2', 'c_valentina', addDays(TODAY, -1), 'poco', 'bien', true, 'Siesta corta, sobre las 13:30 se despertó. Muy buen humor toda la tarde.'),
  log('lg3', 'c_mateo', addDays(TODAY, -1), 'bien', 'bien', false, null),
  log('lg4', 'c_nora', addDays(TODAY, -1), 'bien', 'poco', true, 'Le ha salido un diente nuevo abajo a la izquierda.'),
  log('lg5', 'c_sofia', addDays(TODAY, -2), 'bien', 'bien', true, 'Día redondo. Hemos hecho pintura con las manos.'),
  log('lg6', 'c_valentina', addDays(TODAY, -2), 'bien', 'bien', false, null),
  log('lg7', 'c_mateo', addDays(TODAY, -2), 'poco', 'bien', true, 'Un poco resfriado, moquitos. Sin fiebre.'),
  log('lg8', 'c_nora', addDays(TODAY, -2), 'bien', 'bien', true, null),
  log('lg9', 'c_sofia', addDays(TODAY, -3), 'poco', 'bien', false, 'Hoy le costó dormirse pero después estuvo estupenda.'),
  log('lg10', 'c_sofia', addDays(TODAY, -4), 'bien', 'bien', true, null),
]

export const POSTS: Post[] = [
  {
    id: 'po1', house_id: HOUSE.id, school_year: SY,
    title: 'Bienvenidos al curso ' + SY,
    body: 'Empezamos curso con mucha ilusión. Esta semana hacemos adaptación suave: los peques nuevos se quedan un ratito más cada día.\n\nOs recuerdo traer una muda completa marcada con el nombre y, si usáis, una muselina o peluche de casa que les dé seguridad.\n\n¡Nos vemos el lunes!',
    photo_url: null, published_at: addDays(TODAY, -25) + 'T09:00:00.000Z', published: true,
  },
  {
    id: 'po2', house_id: HOUSE.id, school_year: SY,
    title: 'Cocinamos: pan de plátano y avena',
    body: 'Hoy hemos amasado con las manos. Textura, olor, sabor... y de postre nos lo hemos comido calentito.\n\nLa receta: 2 plátanos maduros, 1 huevo de nuestras gallinas, 100 g de copos de avena y canela. Al horno 25 min. Sin azúcar añadido.',
    photo_url: null, published_at: addDays(TODAY, -9) + 'T18:20:00.000Z', published: true,
  },
  {
    id: 'po3', house_id: HOUSE.id, school_year: SY,
    title: 'Salida al Parque de Santander',
    body: 'Mañana de hojas secas, piñas y muchísimo barro. Traed botas de agua el resto de la semana, que vamos a repetir.',
    photo_url: null, published_at: addDays(TODAY, -3) + 'T17:05:00.000Z', published: true,
  },
  {
    id: 'po4', house_id: HOUSE.id, school_year: PREV_SY,
    title: 'Fiesta de fin de curso ' + PREV_SY,
    body: 'Cerramos el curso con merienda en el patio y un álbum de fotos para cada familia. Gracias por un año precioso.',
    photo_url: null, published_at: `${PREV_SY.slice(5)}-06-20T18:00:00.000Z`, published: true,
  },
]

export const DOCS: Doc[] = [
  {
    id: 'd1', house_id: HOUSE.id, child_id: null, kind: 'nota',
    title: 'Normas de convivencia y salud ' + SY,
    description: 'Horarios, protocolo de fiebre, qué traer cada día.',
    file_url: 'https://drive.google.com/', signed_file_url: null,
    status: 'informativo', created_at: addDays(TODAY, -26) + 'T10:00:00.000Z',
  },
  {
    id: 'd2', house_id: HOUSE.id, child_id: null, kind: 'nota',
    title: 'Menú del trimestre',
    description: 'Elaborado por nutricionista infantil. Producto de temporada.',
    file_url: 'https://drive.google.com/', signed_file_url: null,
    status: 'informativo', created_at: addDays(TODAY, -20) + 'T10:00:00.000Z',
  },
  {
    id: 'd3', house_id: HOUSE.id, child_id: 'c_sofia', kind: 'contrato',
    title: 'Contrato de plaza ' + SY + ' · Sofía',
    description: 'Revísalo, fírmalo y súbelo aquí. Si prefieres papel, lo tienes también en la entrada.',
    file_url: 'https://drive.google.com/', signed_file_url: null,
    status: 'pendiente', created_at: addDays(TODAY, -24) + 'T10:00:00.000Z',
  },
  {
    id: 'd4', house_id: HOUSE.id, child_id: 'c_sofia', kind: 'otro',
    title: 'Autorización de imagen',
    description: 'Para poder publicar fotos en el blog interno de la app.',
    file_url: 'https://drive.google.com/', signed_file_url: 'https://drive.google.com/',
    status: 'firmado', created_at: addDays(TODAY, -24) + 'T10:05:00.000Z',
  },
  {
    id: 'd5', house_id: HOUSE.id, child_id: 'c_valentina', kind: 'contrato',
    title: 'Contrato de plaza ' + SY + ' · Valentina',
    description: null,
    file_url: 'https://drive.google.com/', signed_file_url: 'https://drive.google.com/',
    status: 'firmado', created_at: addDays(TODAY, -24) + 'T10:10:00.000Z',
  },
]
