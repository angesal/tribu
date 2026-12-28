import { NavLink, useNavigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useSession } from '../lib/session'
import { Icon } from './ui'

const ADMIN_TABS = [
  { to: '/', label: 'Hoy', icon: Icon.home },
  { to: '/caja', label: 'Caja', icon: Icon.box },
  { to: '/ninos', label: 'Peques', icon: Icon.kids },
  { to: '/blog', label: 'Blog', icon: Icon.book },
  { to: '/ajustes', label: 'Ajustes', icon: Icon.gear },
]

const PARENT_TABS = [
  { to: '/', label: 'Hoy', icon: Icon.home },
  { to: '/blog', label: 'Blog', icon: Icon.book },
  { to: '/documentos', label: 'Papeles', icon: Icon.doc },
  { to: '/cuenta', label: 'Cuenta', icon: Icon.gear },
]

export function TabBar() {
  const { isAdmin } = useSession()
  const tabs = isAdmin ? ADMIN_TABS : PARENT_TABS
  return (
    <nav className="tabbar">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.to === '/'}>
          {({ isActive }) => (
            <>
              <span className={`tabicon${isActive ? ' on' : ''}`}>{t.icon}</span>
              {t.label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

export function Screen({
  title, subtitle, back, action, children, hideTabs,
}: {
  title: string
  subtitle?: string | null
  back?: boolean
  action?: ReactNode
  children: ReactNode
  hideTabs?: boolean
}) {
  const navigate = useNavigate()
  return (
    <div className="app">
      <header className="topbar">
        {back && (
          <button className="back" onClick={() => navigate(-1)} aria-label="Volver">
            ‹
          </button>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <h1 className="truncate">{title}</h1>
          {subtitle && <div className="sub truncate">{subtitle}</div>}
        </div>
        {action}
      </header>
      <main className="content">{children}</main>
      {!hideTabs && <TabBar />}
    </div>
  )
}
