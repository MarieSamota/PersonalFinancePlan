import { getAuth } from './auth.js'

const SERVER_DOWN = 'Сервер недоступен, попробуйте позже'
const LOGIN_AGAIN = 'Требуется вход, войдите заново'

async function request(method, path, body) {
  const url = new URL(`/api/v1${path}`, window.location.origin)
  url.searchParams.set('auth', getAuth())

  const options = { method }
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' }
    options.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(url, options)
  } catch {
    throw new Error(SERVER_DOWN)
  }

  if (response.status === 204) {
    return null
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const message = response.status === 401 ? LOGIN_AGAIN : data?.error
    const error = new Error(message ?? SERVER_DOWN)
    error.status = response.status
    error.details = data?.details ?? []
    throw error
  }
  if (data === null) {
    throw new Error(SERVER_DOWN)
  }
  return data
}

export function getJson(path) {
  return request('GET', path)
}

export function sendJson(method, path, body) {
  return request(method, path, body)
}
