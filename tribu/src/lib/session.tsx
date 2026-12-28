import {
  createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode,
} from 'react'
import { api } from './data'
import type { House, Profile, Session } from './types'
import { readableOn, shade } from './utils'

interface Ctx {
  loading: boolean
  session: Session | null
  profile: Profile | null
  house: House | null
  isAdmin: boolean
  /** Mensaje que viene de un intento de acceso fallido (p.ej. email no invitado). */
  notice: string | null
  clearNotice: () => void
  /** Devuelve true si ya hay sesión; false si se ha enviado un enlace por email. */
  signIn: (email: string) => Promise<boolean>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  setHouse: (h: House) => void
}

const SessionContext = createContext<Ctx | null>(null)

/** Aplica el color de marca de la casa a las variables CSS. */
function applyTheme(house: House | null) {
  const root = document.documentElement
  const brand = house?.brand_color ?? '#8a6a52'
  const bg = house?.bg_color ?? '#faf7f4'
  root.style.setProperty('--brand', brand)
  root.style.setProperty('--brand-ink', readableOn(brand))
  root.style.setProperty('--brand-soft', shade(brand, 0.42))
  root.style.setProperty('--brand-softer', shade(brand, 0.56))
  root.style.setProperty('--brand-deep', shade(brand, -0.18))
  root.style.setProperty('--bg', bg)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', brand)
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      const s = await api().getSession()
      setSession(s)
      // Sin sesión, en demo pintamos igualmente el tema de la casa para que
      // un enlace personalizado (?casa=…&color=…) se vea ya en el login.
      applyTheme(s?.house ?? (await api().previewHouse?.()) ?? null)
    } catch (e) {
      setSession(null)
      setNotice(e instanceof Error ? e.message : null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
    // Al volver del enlace del email la sesión aparece de forma asíncrona.
    return api().onAuthChange?.(() => void refresh())
  }, [refresh])

  const value = useMemo<Ctx>(
    () => ({
      loading,
      session,
      profile: session?.profile ?? null,
      house: session?.house ?? null,
      isAdmin: session?.profile.role === 'admin',
      notice,
      clearNotice: () => setNotice(null),
      async signIn(email) {
        setNotice(null)
        const r = await api().signIn(email)
        if (r === 'link-sent') return false
        setSession(r)
        applyTheme(r.house)
        return true
      },
      async signOut() {
        await api().signOut()
        setSession(null)
        setNotice(null)
        applyTheme(null)
      },
      refresh,
      setHouse(h) {
        setSession((prev) => (prev ? { ...prev, house: h } : prev))
        applyTheme(h)
      },
    }),
    [loading, session, notice, refresh],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): Ctx {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession fuera de SessionProvider')
  return ctx
}
