import { getAuth } from './auth.js'

const SERVER_DOWN = 'Сервер недоступен, попробуйте позже'
const LOGIN_AGAIN = 'Требуется вход, войдите заново'

export async function getJson(path) {
  const url = new URL(`/api/v1${path}`, window.location.origin)
  url.searchParams.set('auth', getAuth())

  let response
  try {
    response = await fetch(url)
  } catch {
    throw new Error(SERVER_DOWN)
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = response.status === 401 ? LOGIN_AGAIN : data?.error
    const error = new Error(message ?? SERVER_DOWN)
    error.status = response.status
    throw error
  }
  if (data === null) {
    throw new Error(SERVER_DOWN)
  }
  return data
}
