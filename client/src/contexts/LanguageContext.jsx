import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { getTranslation } from '../i18n/translations.js'
import { loadEncryptedItem, saveEncryptedItem } from '../utils/cryptoStorage.js'

const LanguageContext = createContext(null)

export function LanguageProvider({ children }) {
  const { user, cryptoKey } = useAuth()
  const [savedLanguage, setSavedLanguage] = useState('ru')
  const [integrityError, setIntegrityError] = useState(false)

  const language = user && cryptoKey ? savedLanguage : 'ru'

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    if (!user || !cryptoKey) {
      return
    }
    let active = true
    loadEncryptedItem(`fp_language_${user}`, cryptoKey).then((result) => {
      if (!active) {
        return
      }
      if (result.error) {
        setSavedLanguage('ru')
        setIntegrityError(true)
        return
      }
      setIntegrityError(false)
      if (result.found && (result.value?.language === 'ru' || result.value?.language === 'en')) {
        setSavedLanguage(result.value.language)
      } else {
        setSavedLanguage('ru')
      }
    })
    return () => {
      active = false
    }
  }, [user, cryptoKey])

  const setLanguage = useCallback(
    (next) => {
      if (!user || !cryptoKey) {
        return
      }
      if (next !== 'ru' && next !== 'en') {
        return
      }
      setSavedLanguage(next)
      setIntegrityError(false)
      saveEncryptedItem(`fp_language_${user}`, cryptoKey, { language: next })
    },
    [user, cryptoKey],
  )

  const toggleLanguage = useCallback(() => {
    setLanguage(savedLanguage === 'ru' ? 'en' : 'ru')
  }, [savedLanguage, setLanguage])

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t: getTranslation(language),
      languageIntegrityError: user && cryptoKey ? integrityError : false,
    }),
    [language, setLanguage, toggleLanguage, user, cryptoKey, integrityError],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }
  return context
}
