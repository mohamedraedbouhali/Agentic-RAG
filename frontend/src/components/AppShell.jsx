import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Logo from './Logo.jsx'
import Avatar from './Avatar.jsx'
import ProfileModal from './ProfileModal.jsx'
import { CloseIcon, LogoutIcon, MenuIcon } from './Icons.jsx'
import s from './AppShell.module.css'

/**
 * Layout shared by the user and admin dashboards:
 * dark sidebar (brand · page-specific content · user card) + light main area.
 */
export default function AppShell({
  sidebar,
  title,
  subtitle,
  topbarRight,
  logoutLabel = 'Déconnexion',
  roleFallback = 'Utilisateur',
  children,
}) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [navOpen, setNavOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  function onLogout() {
    logout()
    navigate('/')
  }

  return (
    <div className={s.root}>
      <aside className={`${s.sidebar} ${navOpen ? s.sidebarOpen : ''}`}>
        <div className={s.brandRow}>
          <Logo size={34} tone="light" subtitle="Agentic Document Analysis" />
          <button className={s.closeNav} onClick={() => setNavOpen(false)} aria-label="Fermer le menu">
            <CloseIcon size={18} />
          </button>
        </div>

        <div className={s.sidebarBody}>{sidebar}</div>

        <div className={s.userCard}>
          <button className={s.userBtn} onClick={() => setProfileOpen(true)} title="Modifier mon profil">
            <Avatar user={user} size={36} />
            <span className={s.userText}>
              <span className={s.userName}>
                {user?.first_name} {user?.last_name}
              </span>
              <span className={s.userRole}>{user?.role_title || roleFallback}</span>
            </span>
          </button>
          <button className={s.logoutBtn} onClick={onLogout} title={logoutLabel} aria-label={logoutLabel}>
            <LogoutIcon size={16} />
          </button>
        </div>
      </aside>

      {navOpen && <div className={s.scrim} onClick={() => setNavOpen(false)} />}

      <div className={s.main}>
        <header className={s.topbar}>
          <button className={s.menuBtn} onClick={() => setNavOpen(true)} aria-label="Ouvrir le menu">
            <MenuIcon size={18} />
          </button>
          <div className={s.titleBlock}>
            <h1 className={s.title}>{title}</h1>
            {subtitle && <p className={s.subtitle}>{subtitle}</p>}
          </div>
          <div className={s.topbarRight}>{topbarRight}</div>
        </header>
        <div className={s.content}>{children}</div>
      </div>

      {profileOpen && <ProfileModal onClose={() => setProfileOpen(false)} />}
    </div>
  )
}
