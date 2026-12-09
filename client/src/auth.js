const KEY = 'auth'

export function isUserId(value) {
  return /^[1-9]\d{0,8}$/.test(value)
}

export function getAuth() {
  const value = sessionStorage.getItem(KEY)
  return value !== null && isUserId(value) ? value : null
}

export function saveAuth(id) {
  sessionStorage.setItem(KEY, id)
  localStorage.removeItem(KEY)
}

export function clearAuth() {
  sessionStorage.removeItem(KEY)
  localStorage.removeItem(KEY)
}

export function userName(id, language = 'ru') {
  if (language === 'en') {
    return id === '1' ? 'Main user' : `User ${id}`
  }
  return id === '1' ? 'Главный пользователь' : `Пользователь ${id}`
}
