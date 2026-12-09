import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getJson } from '../api.js'
import { clearAuth, getAuth, saveAuth } from '../auth.js'
import { importAesKey } from '../utils/cryptoStorage.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getAuth)
  const [cryptoKey, setCryptoKey] = useState(null)
  const [keyLoading, setKeyLoading] = useState(() => getAuth() !== null)
  const [keyError, setKeyError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!user) {
      return
    }
    let active = true
    getJson('/storage-key')
      .then((data) => importAesKey(data.key))
      .then((imported) => {
        if (!active) {
          return
        }
        setCryptoKey(imported)
        setKeyError(null)
        setKeyLoading(false)
      })
      .catch((error) => {
        if (!active) {
          return
        }
        setCryptoKey(null)
        setKeyError(error)
        setKeyLoading(false)
      })
    return () => {
      active = false
    }
  }, [user, attempt])

  const login = useCallback((id) => {
    saveAuth(id)
    setCryptoKey(null)
    setKeyError(null)
    setKeyLoading(true)
    setUser(id)
  }, [])

  const logout = useCallback(() => {
    clearAuth()
    setCryptoKey(null)
    setKeyError(null)
    setKeyLoading(false)
    setUser(null)
  }, [])

  const retryKey = useCallback(() => {
    setKeyError(null)
    setKeyLoading(true)
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuth: user !== null,
      cryptoKey,
      keyLoading,
      keyError,
      login,
      logout,
      retryKey,
    }),
    [user, cryptoKey, keyLoading, keyError, login, logout, retryKey],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
