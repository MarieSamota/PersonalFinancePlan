const KEY = 'auth'

export function isUserId(value) {
  return /^[1-9]\d{0,8}$/.test(value)
}

export function getAuth() {
  const value = localStorage.getItem(KEY)
  return value !== null && isUserId(value) ? value : null
}

export function saveAuth(id) {
  localStorage.setItem(KEY, id)
}

export function clearAuth() {
  localStorage.removeItem(KEY)
}

export function userName(id) {
  return id === '1' ? 'Главный пользователь' : `Пользователь ${id}`
}
