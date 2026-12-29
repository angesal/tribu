import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { DataApi } from './api'
import type { Child, DailyLog, Doc, House, Post, Profile, Session, Stock3, Supply } from '../types'
import { toISODate } from '../utils'

/**
 * Adaptador de produccion.
 *
 * Requiere el esquema de supabase/schema.sql aplicado, con RLS activo.
 * La seguridad real vive en las politicas de Postgres, no aqui: este
 * fichero solo traduce llamadas. Ver docs/ARQUITECTURA.md.
 */

let client: SupabaseClient | null = null

/**
 * Normaliza la URL del proyecto.
 *
 * Copiar la URL del panel de Supabase arrastra con facilidad una barra final
 * o un espacio, y entonces la petición sale con doble barra y el servidor
 * responde «Invalid path specified in request URL», que no dice nada sobre
 * la causa. Mejor arreglarlo aquí que perder una tarde.
 */
function cleanUrl(raw: string): string {
  const url = raw.trim().replace(/\/+$/, '')
  try {
    const u = new URL(url)
    if (u.pathname !== '/' && u.pathname !== '') {
      throw new Error(
        `VITE_SUPABASE_URL no debe llevar ninguna ruta detrás del dominio. ` +
          `Debe ser algo como https://xxxx.supabase.co, y tienes "${url}".`,
      )
    }
    return u.origin
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('VITE_SUPABASE_URL')) throw e
    throw new Error(
      `VITE_SUPABASE_URL no parece una dirección válida: "${raw}". ` +
        `Debe ser algo como https://xxxx.supabase.co`,
    )
  }
}

function sb(): SupabaseClient {
  if (!client) {
    const url = import.meta.env.VITE_SUPABASE_URL
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY
    if (!url || !key) {
      throw new Error(
        'Faltan VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY. ' +
          'Usa VITE_BACKEND=demo o configura las variables.',
      )
    }
    client = createClient(cleanUrl(url), String(key).trim(), {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  }
  return client
}

/** Contexto de la sesion en memoria (house_id se usa en casi todos los inserts). */
let ctx: { profile: Profile; house: House } | null = null

function need() {
  if (!ctx) throw new Error('Sesión no iniciada')
  return ctx
}

function ok<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

async function loadContext(userId: string): Promise<Session | null> {
  const prof = ok(
    await sb().from('profiles').select('*').eq('id', userId).maybeSingle(),
  ) as (Omit<Profile, 'child_ids'> & { child_ids?: string[] }) | null
  if (!prof) return null

  const links = ok(
    await sb().from('guardians').select('child_id').eq('profile_id', userId),
  ) as Array<{ child_id: string }>

  const house = ok(
    await sb().from('houses').select('*').eq('id', prof.house_id).single(),
  ) as House

  const profile: Profile = { ...prof, child_ids: links.map((l) => l.child_id) }
  ctx = { profile, house }
  return { profile, house }
}

export function createSupabaseApi(): DataApi {
  const api: DataApi = {
    kind: 'supabase',

    async getSession() {
      const { data } = await sb().auth.getUser()
      if (!data.user) return null
      let session = await loadContext(data.user.id)
      if (!session) {
        // Puede ser una reinvitación a alguien que ya tenía cuenta.
        await sb().rpc('claim_invite')
        session = await loadContext(data.user.id)
      }
      if (!session) {
        // Usuario autenticado pero sin perfil: no esta invitado a ninguna casa.
        // Cerramos sesion para que no se quede en un limbo sin datos.
        await sb().auth.signOut()
        throw new Error(
          'Tu correo no está dado de alta en ninguna casa. ' +
            'Pídele a tu madre de día que te invite con este mismo email.',
        )
      }
      return session
    },

    /** Enlace magico: sin contrasenas que recordar ni que recuperar. */
    async signIn(email) {
      const { error } = await sb().auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: window.location.origin },
      })
      if (error) {
        // El trigger de Postgres bloquea las altas sin invitacion.
        if (/invit|not allowed|Database error|signups? not allowed/i.test(error.message)) {
          throw new Error(
            'Ese correo no está dado de alta todavía. ' +
              'Pídele a tu madre de día que te invite con este mismo email.',
          )
        }
        if (/rate limit|too many/i.test(error.message)) {
          throw new Error(
            'Se han enviado demasiados correos seguidos. Espera unos minutos ' +
              'e inténtalo de nuevo.',
          )
        }
        throw new Error(error.message)
      }
      return 'link-sent' as const
    },

    async signOut() {
      ctx = null
      await sb().auth.signOut()
    },

    onAuthChange(cb) {
      const { data } = sb().auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
          cb()
        }
      })
      return () => data.subscription.unsubscribe()
    },

    async uploadFile(bucket, path, file) {
      const { house } = need()
      const clean = path.replace(/[^a-zA-Z0-9._/-]/g, '-')
      const key = `${house.id}/${clean}`
      const { error } = await sb().storage.from(bucket).upload(key, file, {
        upsert: true,
        contentType: file.type || undefined,
      })
      if (error) throw new Error(error.message)
      return `${bucket}:${key}`
    },

    async fileUrl(ref) {
      if (!ref) return null
      // Enlaces externos (Drive, etc.) se devuelven tal cual.
      if (!ref.includes(':') || /^https?:/i.test(ref)) return ref
      const [bucket, ...rest] = ref.split(':')
      const key = rest.join(':')
      const { data, error } = await sb().storage.from(bucket).createSignedUrl(key, 60 * 10)
      if (error) return null
      return data.signedUrl
    },

    async updateHouse(patch) {
      const { house } = need()
      const row = ok(
        await sb().from('houses').update(patch).eq('id', house.id).select().single(),
      ) as House
      ctx = { ...need(), house: row }
      return row
    },

    async listChildren(opts) {
      let q = sb().from('children').select('*').order('short_name')
      if (!opts?.includeInactive) q = q.eq('active', true)
      return ok(await q) as Child[]
    },

    async getChild(id) {
      return ok(await sb().from('children').select('*').eq('id', id).maybeSingle()) as Child | null
    },

    async saveChild(child) {
      const { house } = need()
      if (child.id) {
        return ok(
          await sb().from('children').update(child).eq('id', child.id).select().single(),
        ) as Child
      }
      const created = ok(
        await sb().from('children').insert({ ...child, house_id: house.id }).select().single(),
      ) as Child
      // la caja base se crea con un trigger en Postgres (ver schema.sql)
      return created
    },

    async setChildActive(id, active) {
      ok(await sb().from('children').update({ active }).eq('id', id).select())
    },

    async deleteChild(id) {
      ok(await sb().from('children').delete().eq('id', id).select())
    },

    async closeSchoolYear(nextYear, leavingChildIds) {
      const { house } = need()
      if (leavingChildIds.length) {
        ok(
          await sb().from('children')
            .update({ active: false, left_school_year: house.current_school_year })
            .in('id', leavingChildIds)
            .select(),
        )
      }
      return api.updateHouse({ current_school_year: nextYear })
    },

    async listProfiles() {
      const rows = ok(await sb().from('profiles').select('*').order('full_name')) as Profile[]
      const links = ok(
        await sb().from('guardians').select('profile_id, child_id'),
      ) as Array<{ profile_id: string; child_id: string }>
      const pending = ok(
        await sb().from('invites').select('*').is('accepted_at', null),
      ) as Array<{ id: string; house_id: string; email: string; full_name: string; phone: string | null; role: 'admin' | 'parent'; child_ids: string[] }>

      const accepted: Profile[] = rows.map((r) => ({
        ...r,
        child_ids: links.filter((l) => l.profile_id === r.id).map((l) => l.child_id),
      }))
      const invited: Profile[] = pending.map((i) => ({
        id: `invite:${i.id}`, house_id: i.house_id, role: i.role,
        full_name: `${i.full_name} (pendiente)`, email: i.email,
        phone: i.phone, avatar_url: null, child_ids: i.child_ids,
      }))
      return [...accepted, ...invited]
    },

    async saveProfile(p) {
      const { house } = need()
      const { child_ids, ...rest } = p

      // Alta nueva o edicion de una invitacion que aun no se ha aceptado.
      if (!p.id || p.id.startsWith('invite:')) {
        const payload = {
          house_id: house.id,
          email: (rest.email ?? '').trim().toLowerCase(),
          full_name: (rest.full_name ?? '').replace(/ \(pendiente\)$/, ''),
          phone: rest.phone, role: rest.role ?? 'parent', child_ids: child_ids ?? [],
          accepted_at: null, // reinvitar vuelve a dejarla pendiente
        }
        const row = ok(
          p.id
            ? await sb().from('invites').update(payload).eq('id', p.id.slice(7)).select().single()
            : await sb().from('invites').upsert(payload, { onConflict: 'house_id,email' }).select().single(),
        ) as { id: string }
        return {
          id: `invite:${row.id}`, house_id: house.id, role: payload.role,
          full_name: payload.full_name, email: payload.email ?? '', phone: payload.phone ?? null,
          avatar_url: null, child_ids: payload.child_ids,
        } as Profile
      }

      const row = ok(
        await sb().from('profiles').update(rest).eq('id', p.id).select().single(),
      ) as Profile
      if (child_ids) {
        ok(await sb().from('guardians').delete().eq('profile_id', row.id).select())
        if (child_ids.length) {
          ok(
            await sb()
              .from('guardians')
              .insert(child_ids.map((c) => ({ profile_id: row.id, child_id: c })))
              .select(),
          )
        }
      }
      return { ...row, child_ids: child_ids ?? [] }
    },

    async removeProfile(id) {
      if (id.startsWith('invite:')) {
        ok(await sb().from('invites').delete().eq('id', id.slice(7)).select())
        return
      }
      ok(await sb().from('profiles').delete().eq('id', id).select())
    },

    async getLogs(date) {
      return ok(await sb().from('daily_logs').select('*').eq('date', date)) as DailyLog[]
    },

    async getChildLogs(childId, limit = 30) {
      return ok(
        await sb().from('daily_logs').select('*')
          .eq('child_id', childId).order('date', { ascending: false }).limit(limit),
      ) as DailyLog[]
    },

    async saveLog(childId, date, patch) {
      const { house, profile } = need()
      return ok(
        await sb().from('daily_logs')
          .upsert(
            {
              house_id: house.id, child_id: childId, date, ...patch,
              updated_at: new Date().toISOString(), updated_by: profile.id,
            },
            { onConflict: 'child_id,date' },
          )
          .select().single(),
      ) as DailyLog
    },

    async listSupplies(childId) {
      let q = sb().from('supplies').select('*')
      if (childId) q = q.eq('child_id', childId)
      return ok(await q) as Supply[]
    },

    async setSupply(childId, item, level: Stock3) {
      // Solo se cambia el nivel de un articulo que ya existe. Un upsert no vale:
      // Postgres valida el NOT NULL de `label` antes de resolver el conflicto.
      const row = ok(
        await sb().from('supplies')
          .update({ level, updated_at: toISODate() })
          .eq('child_id', childId)
          .eq('item', item)
          .select()
          .maybeSingle(),
      ) as Supply | null
      if (!row) throw new Error('No se ha encontrado el artículo o no tienes permiso para cambiarlo.')
      return row
    },

    async addSupplyItem(childId, label) {
      const { house } = need()
      const item = label.toLowerCase().replace(/\s+/g, '-').slice(0, 24) + '-' + Date.now().toString(36).slice(-4)
      return ok(
        await sb().from('supplies')
          .insert({ house_id: house.id, child_id: childId, item, label, level: 'mucho', updated_at: toISODate() })
          .select().single(),
      ) as Supply
    },

    async removeSupplyItem(id) {
      ok(await sb().from('supplies').delete().eq('id', id).select())
    },

    async listPosts() {
      return ok(
        await sb().from('posts').select('*').order('published_at', { ascending: false }),
      ) as Post[]
    },

    async savePost(p) {
      const { house } = need()
      if (p.id) {
        return ok(await sb().from('posts').update(p).eq('id', p.id).select().single()) as Post
      }
      return ok(
        await sb().from('posts')
          .insert({ school_year: house.current_school_year, ...p, house_id: house.id })
          .select().single(),
      ) as Post
    },

    async deletePost(id) {
      ok(await sb().from('posts').delete().eq('id', id).select())
    },

    async listDocs() {
      return ok(
        await sb().from('documents').select('*').order('created_at', { ascending: false }),
      ) as Doc[]
    },

    async saveDoc(d) {
      const { house } = need()
      if (d.id) {
        return ok(await sb().from('documents').update(d).eq('id', d.id).select().single()) as Doc
      }
      return ok(
        await sb().from('documents').insert({ ...d, house_id: house.id }).select().single(),
      ) as Doc
    },

    async deleteDoc(id) {
      ok(await sb().from('documents').delete().eq('id', id).select())
    },
  }
  return api
}
