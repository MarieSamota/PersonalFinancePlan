import { Link } from 'react-router-dom'
import { useLanguage } from '../contexts/LanguageContext.jsx'

function Home() {
  const { t } = useLanguage()

  return (
    <>
      <div className="page-top">
        <h1>{t.brand}</h1>
      </div>
      <div className="card">
        <p>{t.homeLead}</p>
        <p>{t.homeDesc}</p>
        <div className="actions">
          <Link className="btn" to="/catalog">
            {t.navCatalog}
          </Link>
          <Link className="btn btn-outline" to="/about">
            {t.navAbout}
          </Link>
        </div>
      </div>
    </>
  )
}

export default Home
