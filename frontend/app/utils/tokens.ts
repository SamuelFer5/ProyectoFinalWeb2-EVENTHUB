// Manejo de los tokens en localStorage.
const ACCESS_KEY = 'eventhub_access_token'
const REFRESH_KEY = 'eventhub_refresh_token'

export function getAccessToken() {
  return import.meta.client ? localStorage.getItem(ACCESS_KEY) : null
}

export function getRefreshToken() {
  return import.meta.client ? localStorage.getItem(REFRESH_KEY) : null
}

export function saveTokens(tokens: { accessToken: string; refreshToken: string }) {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken)
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken)
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY)
  localStorage.removeItem(REFRESH_KEY)
}
