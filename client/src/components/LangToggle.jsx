import { useLanguage } from '../contexts/LanguageContext.jsx'

export function LangToggle() {
  const { language, setLanguage, t } = useLanguage()

  return (
    <div className="seg-toggle" role="group" aria-label={t.langLabel}>
      <button
        type="button"
        aria-pressed={language === 'ru'}
        aria-label="Русский"
        onClick={() => setLanguage('ru')}
      >
        RU
      </button>
      <button
        type="button"
        aria-pressed={language === 'en'}
        aria-label="English"
        onClick={() => setLanguage('en')}
      >
        EN
      </button>
    </div>
  )
}
