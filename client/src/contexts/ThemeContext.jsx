import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useAuth } from './AuthContext.jsx'
import { loadEncryptedItem, saveEncryptedItem } from '../utils/cryptoStorage.js'

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const { user, cryptoKey } = useAuth()
  const [savedTheme, setSavedTheme] = useState('light')
  const [integrityError, setIntegrityError] = useState(false)

  const theme = user && cryptoKey ? savedTheme : 'light'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!user || !cryptoKey) {
      return
    }
    let active = true
    loadEncryptedItem(`fp_theme_${user}`, cryptoKey).then((result) => {
      if (!active) {
        return
      }
      if (result.error) {
        setSavedTheme('light')
        setIntegrityError(true)
        return
      }
      setIntegrityError(false)
      if (result.found && (result.value?.theme === 'light' || result.value?.theme === 'dark')) {
        setSavedTheme(result.value.theme)
      } else {
        setSavedTheme('light')
      }
    })
    return () => {
      active = false
    }
  }, [user, cryptoKey])

  const setTheme = useCallback(
    (next) => {
      if (!user || !cryptoKey) {
        return
      }
      if (next !== 'light' && next !== 'dark') {
        return
      }
      setSavedTheme(next)
      setIntegrityError(false)
      saveEncryptedItem(`fp_theme_${user}`, cryptoKey, { theme: next })
    },
    [user, cryptoKey],
  )

  const toggleTheme = useCallback(() => {
    setTheme(savedTheme === 'light' ? 'dark' : 'light')
  }, [savedTheme, setTheme])

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      toggleTheme,
      themeIntegrityError: user && cryptoKey ? integrityError : false,
    }),
    [theme, setTheme, toggleTheme, user, cryptoKey, integrityError],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider')
  }
  return context
}
