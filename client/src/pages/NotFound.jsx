import { Link, useLocation } from 'react-router-dom'

function NotFound({ title = 'Страница не найдена' }) {
  const { pathname } = useLocation()

  return (
    <div className="card center">
      <p className="error-code">404</p>
      <h1>{title}</h1>
      <p className="muted">Адрес {pathname} не найден</p>
      <div className="actions center-actions">
        <Link className="btn" to="/">
          На главную
        </Link>
      </div>
    </div>
  )
}

export default NotFound
