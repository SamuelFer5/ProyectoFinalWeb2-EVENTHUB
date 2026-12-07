export interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'organizer' | 'attendee'
  authProvider: string
  isEmailVerified: boolean
  isActive: boolean
}

export const useAuth = () => {
  const { request } = useApi()
  const user = useState<User | null>('auth-user', () => null)
  const ready = useState<boolean>('auth-ready', () => false)

  const isLoggedIn = computed(() => Boolean(user.value))

  function hasRole(...roles: string[]) {
    return Boolean(user.value && roles.includes(user.value.role))
  }

  async function loadUser() {
    if (!getAccessToken()) {
      user.value = null
      ready.value = true
      return
    }
    try {
      const res = await request<{ data: User }>('/auth/me')
      user.value = res.data
    } catch {
      clearTokens()
      user.value = null
    } finally {
      ready.value = true
    }
  }

  async function login(email: string, password: string) {
    const res = await request<any>('/auth/login', { method: 'POST', body: { email, password } })
    saveTokens(res.data)
    user.value = res.data.user
    return res.data.user as User
  }

  async function loginWithGoogle(idToken: string) {
    const res = await request<any>('/auth/google', { method: 'POST', body: { idToken } })
    saveTokens(res.data)
    user.value = res.data.user
    return res.data.user as User
  }

  async function register(payload: { name: string; email: string; password: string; role: string }) {
    const res = await request<any>('/auth/register', { method: 'POST', body: payload })
    return res.data.message as string
  }

  async function verifyEmail(token: string) {
    const res = await request<any>('/auth/verify-email', { method: 'POST', body: { token } })
    return res.data.message as string
  }

  async function resendVerification(email: string) {
    const res = await request<any>('/auth/resend-verification', { method: 'POST', body: { email } })
    return res.data.message as string
  }

  async function forgotPassword(email: string) {
    const res = await request<any>('/auth/forgot-password', { method: 'POST', body: { email } })
    return res.data.message as string
  }

  async function resetPassword(token: string, newPassword: string) {
    const res = await request<any>('/auth/reset-password', { method: 'POST', body: { token, newPassword } })
    return res.data.message as string
  }

  async function updateProfile(name: string) {
    const res = await request<any>('/users/me', { method: 'PATCH', body: { name } })
    user.value = res.data
  }

  async function logout() {
    const refreshToken = getRefreshToken()
    if (refreshToken) {
      await request('/auth/logout', { method: 'POST', body: { refreshToken } }).catch(() => {})
    }
    clearTokens()
    user.value = null
    await navigateTo('/login')
  }

  // Pagina de inicio segun el rol.
  function homeForRole(role?: string) {
    if (role === 'admin') return '/admin'
    if (role === 'organizer') return '/organizer'
    return '/'
  }

  return {
    user,
    ready,
    isLoggedIn,
    hasRole,
    loadUser,
    login,
    loginWithGoogle,
    register,
    verifyEmail,
    resendVerification,
    forgotPassword,
    resetPassword,
    updateProfile,
    logout,
    homeForRole,
  }
}
