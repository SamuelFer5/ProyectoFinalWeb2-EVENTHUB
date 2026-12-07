// Paginas de login/registro: si ya hay sesion, se envia al inicio de su rol.
export default defineNuxtRouteMiddleware(() => {
  const { user, homeForRole } = useAuth()
  if (user.value) {
    return navigateTo(homeForRole(user.value.role))
  }
})
