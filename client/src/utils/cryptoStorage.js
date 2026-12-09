function toBase64(bytes) {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function fromBase64(text) {
  const binary = atob(text)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

export async function importAesKey(base64Key) {
  const rawKey = fromBase64(base64Key)
  return window.crypto.subtle.importKey(
    'raw',
    rawKey,
    { name: 'AES-GCM' },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encryptJson(cryptoKey, value) {
  const iv = window.crypto.getRandomValues(new Uint8Array(12))
  const encoded = new TextEncoder().encode(JSON.stringify(value))
  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    encoded,
  )
  return {
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(cipherBuffer)),
  }
}

export async function decryptJson(cryptoKey, payload) {
  if (!payload || typeof payload.iv !== 'string' || typeof payload.data !== 'string') {
    throw new Error('Invalid encrypted payload')
  }
  const iv = fromBase64(payload.iv)
  const cipherBytes = fromBase64(payload.data)
  const plainBuffer = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    cipherBytes,
  )
  const text = new TextDecoder().decode(plainBuffer)
  return JSON.parse(text)
}

export async function saveEncryptedItem(storageKey, cryptoKey, value) {
  const encrypted = await encryptJson(cryptoKey, value)
  localStorage.setItem(storageKey, JSON.stringify(encrypted))
}

export async function loadEncryptedItem(storageKey, cryptoKey) {
  const raw = localStorage.getItem(storageKey)
  if (raw === null) {
    return { found: false, value: null, error: false }
  }
  try {
    const parsed = JSON.parse(raw)
    const value = await decryptJson(cryptoKey, parsed)
    return { found: true, value, error: false }
  } catch {
    return { found: true, value: null, error: true }
  }
}
