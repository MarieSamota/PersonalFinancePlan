import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { userName } from '../auth.js'
import { useAuth } from '../contexts/AuthContext.jsx'
import { useLanguage } from '../contexts/LanguageContext.jsx'
import { usePlanState } from '../contexts/PlanContext.jsx'
import { useTheme } from '../contexts/ThemeContext.jsx'
import { LangToggle } from './LangToggle.jsx'
import { ThemeToggle } from './ThemeToggle.jsx'

function linkClass({ isActive }) {
  return isActive ? 'active' : ''
}

function Navigation() {
  const { isAuth } = useAuth()
  const { t } = useLanguage()
  const { items } = usePlanState()
  const totalCount = items.reduce((sum, item) => sum + item.count, 0)

  return (
    <nav>
      <NavLink to="/" end className={linkClass}>
        {t.navHome}
      </NavLink>
      <NavLink to="/catalog" className={linkClass}>
        {t.navCatalog}
      </NavLink>
      <NavLink to="/dashboard" className={linkClass}>
        {t.navDashboard}
        {totalCount > 0 ? ` (${totalCount})` : ''}
      </NavLink>
      <NavLink to="/about" className={linkClass}>
        {t.navAbout}
      </NavLink>
      {!isAuth && (
        <NavLink to="/login" className={linkClass}>
          {t.navLogin}
        </NavLink>
      )}
    </nav>
  )
}

function UserAvatar() {
  const { user } = useAuth()
  const { language } = useLanguage()
  const fullName = userName(user, language)

  return (
    <span className="user-avatar" title={fullName} aria-label={fullName}>
      {user}
    </span>
  )
}

function UserMenu() {
  const { user, cryptoKey, logout } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()

  if (!user) {
    return null
  }

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <div className="user">
      {cryptoKey && (
        <>
          <ThemeToggle />
          <LangToggle />
        </>
      )}
      <UserAvatar />
      <button className="logout" type="button" onClick={handleLogout}>
        {t.logout}
      </button>
    </div>
  )
}

function Header() {
  const { t } = useLanguage()

  return (
    <header className="site-header">
      <div className="container">
        <Link className="brand" to="/">
          {t.brand}
        </Link>
        <Navigation />
        <UserMenu />
      </div>
    </header>
  )
}

function Layout() {
  const { keyError, retryKey } = useAuth()
  const { themeIntegrityError } = useTheme()
  const { languageIntegrityError, t } = useLanguage()
  const { planIntegrityError } = usePlanState()
  const hasIntegrityError = themeIntegrityError || languageIntegrityError || planIntegrityError

  return (
    <>
      <Header />
      <main className="container">
        {keyError && (
          <div className="card integrity-banner">
            <span>{t.keyErrorText}</span>
            <button className="btn btn-outline" type="button" onClick={retryKey}>
              {t.retry}
            </button>
          </div>
        )}
        {hasIntegrityError && (
          <div className="card integrity-banner" role="alert">
            <span>{t.integrityWarning}</span>
          </div>
        )}
        <Outlet />
      </main>
    </>
  )
}

export default Layout
