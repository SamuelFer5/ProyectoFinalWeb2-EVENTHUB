// Todas las llamadas HTTP al backend pasan por aqui:
// agrega el token, renueva la sesion si el access token vencio y normaliza los errores.

let refreshing: Promise<boolean> | null = null

export function getErrorMessage(err: any) {
  return err?.data?.error || err?.message || 'Ocurrio un error inesperado'
}

export const useApi = () => {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase

  async function refreshTokens() {
    const refreshToken = getRefreshToken()
    if (!refreshToken) return false

    // Si varias peticiones fallan a la vez, solo se hace un refresh.
    if (!refreshing) {
      refreshing = $fetch<any>('/auth/refresh', {
        baseURL,
        method: 'POST',
        body: { refreshToken },
      })
        .then((res) => {
          saveTokens(res.data)
          return true
        })
        .catch(() => {
          clearTokens()
          return false
        })
        .finally(() => {
          refreshing = null
        })
    }
    return refreshing
  }

  async function request<T = any>(path: string, options: any = {}, retry = true): Promise<T> {
    const token = getAccessToken()
    const headers = { ...(options.headers || {}) }
    if (token) headers.Authorization = `Bearer ${token}`

    try {
      return await $fetch<T>(path, { baseURL, ...options, headers })
    } catch (err: any) {
      if (err?.response?.status === 401 && token && retry && (await refreshTokens())) {
        return request<T>(path, options, false)
      }
      throw new Error(getErrorMessage(err))
    }
  }

  return { request }
}
