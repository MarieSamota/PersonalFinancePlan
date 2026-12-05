import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { userName } from '../auth.js'

function linkClass({ isActive }) {
  return isActive ? 'active' : ''
}

function Layout({ user, onLogout }) {
  const navigate = useNavigate()

  function handleLogout() {
    onLogout()
    navigate('/login')
  }

  return (
    <>
      <header className="site-header">
        <div className="container">
          <Link className="brand" to="/">
            Финансовый план
          </Link>
          <nav>
            <NavLink to="/" end className={linkClass}>
              Главная
            </NavLink>
            <NavLink to="/catalog" className={linkClass}>
              Транзакции
            </NavLink>
            <NavLink to="/dashboard" className={linkClass}>
              Личный кабинет
            </NavLink>
            <NavLink to="/about" className={linkClass}>
              О проекте
            </NavLink>
            {!user && (
              <NavLink to="/login" className={linkClass}>
                Вход
              </NavLink>
            )}
          </nav>
          {user && (
            <div className="user">
              <span>{userName(user)}</span>
              <button className="logout" type="button" onClick={handleLogout}>
                Выйти
              </button>
            </div>
          )}
        </div>
      </header>
      <main className="container">
        <Outlet />
      </main>
    </>
  )
}

export default Layout
