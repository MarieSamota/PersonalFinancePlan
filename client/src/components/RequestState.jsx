import { useLanguage } from '../contexts/LanguageContext.jsx'

function RequestState({ loading, error, onRetry }) {
  const { t } = useLanguage()

  if (loading) {
    return <p className="muted">{t.loading}</p>
  }

  return (
    <div className="card center">
      <p>{error.message}</p>
      <button className="btn" type="button" onClick={onRetry}>
        {t.retry}
      </button>
    </div>
  )
}

export default RequestState
