import type { DataApi } from './api'
import type {
  Child, DailyLog, Doc, House, Post, Profile, Session, Stock3, Supply,
} from '../types'
import { shade, toISODate, uid } from '../utils'
import * as seed from './seed'

const KEY = 'tribu.demo.v4'
const SESSION_KEY = 'tribu.demo.session'
const BRAND_KEY = 'tribu.demo.branding'

interface DB {
  house: House
  children: Child[]
  profiles: Profile[]
  logs: DailyLog[]
  supplies: Supply[]
  posts: Post[]
  docs: Doc[]
}

function fresh(): DB {
  return {
    house: structuredClone(seed.HOUSE),
    children: structuredClone(seed.CHILDREN),
    profiles: structuredClone(seed.PROFILES),
    logs: structuredClone(seed.LOGS),
    supplies: structuredClone(seed.SUPPLIES),
    posts: structuredClone(seed.POSTS),
    docs: structuredClone(seed.DOCS),
  }
}

/**
 * Demo personalizada por enlace. Sirve para enseñársela a una madre de día
 * concreta con SU nombre y SU color desde el primer segundo:
 *
 *   https://…/?casa=La%20Casita%20de%20Ana&color=6f8060&lema=En%20Malasaña
 *
 * Los parámetros van antes del `#`. Se aplican una sola vez por combinación,
 * para no pisar los cambios que ella haga luego en Ajustes.
 */
function applyBranding(db: DB): DB {
  let q: URLSearchParams
  try {
    q = new URLSearchParams(location.search)
  } catch {
    return db
  }
  const casa = q.get('casa')
  const lema = q.get('lema')
  const color = q.get('color')
  if (!casa && !lema && !color) return db

  const sig = `${casa ?? ''}|${lema ?? ''}|${color ?? ''}`
  try {
    if (localStorage.getItem(BRAND_KEY) === sig) return db
    localStorage.setItem(BRAND_KEY, sig)
  } catch {
    /* sin storage: se aplica en cada carga, que tampoco pasa nada */
  }

  if (casa) db.house.name = casa
  if (lema) db.house.tagline = lema
  if (color) {
    const hex = color.startsWith('#') ? color : `#${color}`
    if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
      db.house.brand_color = hex
      db.house.bg_color = shade(hex, 0.9)
    }
  }
  write(db)
  return db
}

function read(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return applyBranding(JSON.parse(raw) as DB)
  } catch {
    /* ignora storage bloqueado */
  }
  const db = fresh()
  write(db)
  return applyBranding(db)
}

function write(db: DB) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {
    /* modo privado: se queda en memoria */
  }
}

/** Simula latencia de red para que la UI se sienta real al probarla. */
const wait = <T,>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(v), 60))

export function createDemoApi(): DataApi {
  const api: DataApi = {
    kind: 'demo',

    async getSession() {
      const id = localStorage.getItem(SESSION_KEY)
      if (!id) return null
      const db = read()
      const profile = db.profiles.find((p) => p.id === id)
      if (!profile) return null
      return wait({ profile, house: db.house })
    },

    async signIn(email) {
      const db = read()
      const profile = db.profiles.find(
        (p) => p.email.toLowerCase() === email.trim().toLowerCase(),
      )
      if (!profile) throw new Error('No encontramos ese email. Prueba con una cuenta de ejemplo.')
      localStorage.setItem(SESSION_KEY, profile.id)
      return wait({ profile, house: db.house })
    },

    async signOut() {
      localStorage.removeItem(SESSION_KEY)
    },

    async uploadFile(_bucket, path, file) {
      // En demo no sale nada del móvil: guardamos solo el nombre.
      return `demo:${path}/${file.name}`
    },

    async fileUrl(ref) {
      if (!ref) return null
      return /^https?:/i.test(ref) ? ref : null
    },

    async demoAccounts() {
      const db = read()
      return db.profiles.map((p) => ({
        email: p.email,
        label: p.full_name,
        role: p.role === 'admin' ? 'Madre de día' : 'Familia',
      }))
    },

    async resetDemo() {
      try {
        localStorage.removeItem(BRAND_KEY)
      } catch {
        /* sin storage */
      }
      write(fresh())
    },

    async previewHouse() {
      return read().house
    },

    async updateHouse(patch) {
      const db = read()
      db.house = { ...db.house, ...patch }
      write(db)
      return wait(db.house)
    },

    async listChildren(opts) {
      const db = read()
      const list = db.children.filter((c) => opts?.includeInactive || c.active)
      return wait(list.sort((a, b) => a.short_name.localeCompare(b.short_name, 'es')))
    },

    async getChild(id) {
      const db = read()
      return wait(db.children.find((c) => c.id === id) ?? null)
    },

    async saveChild(child) {
      const db = read()
      if (child.id) {
        const i = db.children.findIndex((c) => c.id === child.id)
        if (i < 0) throw new Error('Niño no encontrado')
        db.children[i] = { ...db.children[i], ...child } as Child
        write(db)
        return wait(db.children[i])
      }
      const created: Child = {
        id: uid('c'), house_id: db.house.id, short_name: '', full_name: '',
        birthdate: toISODate(), photo_url: null, allergies: null, other_info: null,
        joined_school_year: db.house.current_school_year,
        left_school_year: null, active: true,
        emergency_contact: null, ...child,
      } as Child
      db.children.push(created)
      // Toda alta crea su caja con los 3 basicos.
      for (const [item, label] of [
        ['ropa', 'Ropa de cambio'], ['panales', 'Pañales'], ['toallitas', 'Toallitas'],
      ] as const) {
        db.supplies.push({
          id: uid('s'), house_id: db.house.id, child_id: created.id,
          item, label, level: 'mucho', updated_at: toISODate(),
        })
      }
      write(db)
      return wait(created)
    },

    async setChildActive(id, active) {
      const db = read()
      const c = db.children.find((x) => x.id === id)
      if (c) c.active = active
      write(db)
    },

    async deleteChild(id) {
      const db = read()
      db.children = db.children.filter((c) => c.id !== id)
      db.logs = db.logs.filter((l) => l.child_id !== id)
      db.supplies = db.supplies.filter((s) => s.child_id !== id)
      db.docs = db.docs.filter((d) => d.child_id !== id)
      for (const p of db.profiles) p.child_ids = p.child_ids.filter((x) => x !== id)
      write(db)
    },

    async closeSchoolYear(nextYear, leavingChildIds) {
      const db = read()
      const cerrado = db.house.current_school_year
      for (const c of db.children) {
        if (leavingChildIds.includes(c.id)) {
          c.active = false
          c.left_school_year = cerrado
        }
      }
      db.house.current_school_year = nextYear
      write(db)
      return wait(db.house)
    },

    async listProfiles() {
      const db = read()
      return wait([...db.profiles])
    },

    async saveProfile(p) {
      const db = read()
      if (p.id) {
        const i = db.profiles.findIndex((x) => x.id === p.id)
        if (i < 0) throw new Error('Perfil no encontrado')
        db.profiles[i] = { ...db.profiles[i], ...p } as Profile
        write(db)
        return wait(db.profiles[i])
      }
      const created: Profile = {
        id: uid('p'), house_id: db.house.id, role: 'parent', full_name: '',
        email: '', phone: null, avatar_url: null, child_ids: [], ...p,
      } as Profile
      db.profiles.push(created)
      write(db)
      return wait(created)
    },

    async removeProfile(id) {
      const db = read()
      db.profiles = db.profiles.filter((p) => p.id !== id)
      write(db)
    },

    async getLogs(date) {
      const db = read()
      return wait(db.logs.filter((l) => l.date === date))
    },

    async getChildLogs(childId, limit = 30) {
      const db = read()
      const list = db.logs
        .filter((l) => l.child_id === childId)
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, limit)
      return wait(list)
    },

    async saveLog(childId, date, patch) {
      const db = read()
      let log = db.logs.find((l) => l.child_id === childId && l.date === date)
      if (!log) {
        log = {
          id: uid('lg'), house_id: db.house.id, child_id: childId, date,
          sleep: null, food: null, poo: null, comment: null,
          updated_at: new Date().toISOString(), updated_by: localStorage.getItem(SESSION_KEY),
        }
        db.logs.push(log)
      }
      Object.assign(log, patch, {
        updated_at: new Date().toISOString(),
        updated_by: localStorage.getItem(SESSION_KEY),
      })
      write(db)
      return wait(log)
    },

    async listSupplies(childId) {
      const db = read()
      const list = childId ? db.supplies.filter((s) => s.child_id === childId) : db.supplies
      return wait([...list])
    },

    async setSupply(childId, item, level) {
      const db = read()
      let s = db.supplies.find((x) => x.child_id === childId && x.item === item)
      if (!s) {
        s = {
          id: uid('s'), house_id: db.house.id, child_id: childId,
          item, label: item, level, updated_at: toISODate(),
        }
        db.supplies.push(s)
      }
      s.level = level
      s.updated_at = toISODate()
      write(db)
      return wait(s)
    },

    async addSupplyItem(childId, label) {
      const db = read()
      const s: Supply = {
        id: uid('s'), house_id: db.house.id, child_id: childId,
        item: label.toLowerCase().replace(/\s+/g, '-') + '-' + uid('x').slice(-4),
        label, level: 'mucho', updated_at: toISODate(),
      }
      db.supplies.push(s)
      write(db)
      return wait(s)
    },

    async removeSupplyItem(id) {
      const db = read()
      db.supplies = db.supplies.filter((s) => s.id !== id)
      write(db)
    },

    async listPosts() {
      const db = read()
      return wait(
        [...db.posts].sort((a, b) => b.published_at.localeCompare(a.published_at)),
      )
    },

    async savePost(p) {
      const db = read()
      if (p.id) {
        const i = db.posts.findIndex((x) => x.id === p.id)
        db.posts[i] = { ...db.posts[i], ...p } as Post
        write(db)
        return wait(db.posts[i])
      }
      const created: Post = {
        id: uid('po'), house_id: db.house.id, title: '', body: '',
        school_year: db.house.current_school_year, photo_url: null,
        published_at: new Date().toISOString(), published: true, ...p,
      } as Post
      db.posts.unshift(created)
      write(db)
      return wait(created)
    },

    async deletePost(id) {
      const db = read()
      db.posts = db.posts.filter((p) => p.id !== id)
      write(db)
    },

    async listDocs() {
      const db = read()
      return wait(
        [...db.docs].sort((a, b) => b.created_at.localeCompare(a.created_at)),
      )
    },

    async saveDoc(d) {
      const db = read()
      if (d.id) {
        const i = db.docs.findIndex((x) => x.id === d.id)
        db.docs[i] = { ...db.docs[i], ...d } as Doc
        write(db)
        return wait(db.docs[i])
      }
      const created: Doc = {
        id: uid('d'), house_id: db.house.id, child_id: null, kind: 'nota',
        title: '', description: null, file_url: null, signed_file_url: null,
        status: 'informativo', created_at: new Date().toISOString(), ...d,
      } as Doc
      db.docs.unshift(created)
      write(db)
      return wait(created)
    },

    async deleteDoc(id) {
      const db = read()
      db.docs = db.docs.filter((x) => x.id !== id)
      write(db)
    },
  }
  return api
}
