import { NavLink, Outlet } from 'react-router-dom'
import { useOnlineStatus, useTheme } from '../hooks/useAppData'
import { GROUPS, NAV } from './navConfig'


export default function Layout() {
  const [theme, toggleTheme] = useTheme()
  const online = useOnlineStatus()

  return (
    <div className="app">
      <header className="app-header">
        <NavLink to="/" className="brand-mark">
          <span className="brand-badge">RB</span>
          <span>
            ROMAN BAU
            <span className="brand-sub">Funding Command Center</span>
          </span>
        </NavLink>
        {!online && <span className="offline-pill">OFFLINE</span>}
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={theme === 'light' ? 'Comuta pe tema intunecata' : 'Comuta pe tema luminoasa'}
          title={theme === 'light' ? 'Tema intunecata' : 'Tema luminoasa'}
        >
          {theme === 'light' ? '◐' : '◑'}
        </button>
      </header>

      <div className="app-body">
        <nav className="sidebar" aria-label="Navigare principala">
          {GROUPS.map((group) => (
            <div key={group}>
              <div className="sidebar-group">{group}</div>
              {NAV.filter((n) => n.group === group).map((n) => (
                <NavLink key={n.to} to={n.to} end={n.to === '/'}>
                  <span className="nav-icon">{n.icon}</span>
                  {n.label}
                </NavLink>
              ))}
            </div>
          ))}
          <div className="sidebar-group">Stare</div>
          <div className="tiny muted" style={{ padding: '0 0.7rem 1rem' }}>
            Datele sunt salvate local pe acest dispozitiv (IndexedDB). Fara cont, fara server.
          </div>
        </nav>

        <main className="main">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Navigare mobila">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'}>
            <span className="nav-icon">{n.icon}</span>
            {n.short}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
