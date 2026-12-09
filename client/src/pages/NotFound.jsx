import { Link, useLocation } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext.jsx'

function NotFound({ title }) {
  const { pathname } = useLocation()
  const { t } = useLanguage()

  return (
    <div className="card center">
      <p className="error-code">404</p>
      <h1>{title ?? t.notFoundTitle}</h1>
      <p className="muted">
        {t.notFoundPath} {pathname} {t.notFoundSuffix}
      </p>
      <div className="actions center-actions">
        <Link className="btn" to="/">
          {t.goHome}
        </Link>
      </div>
    </div>
  )
}

export default NotFound
