// Protege paginas: requiere sesion y, si la pagina define meta.roles, un rol permitido.
// Ojo: esto solo mejora la experiencia; los permisos reales los valida el backend.
export default defineNuxtRouteMiddleware((to) => {
  const { user } = useAuth()

  if (!user.value) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }

  const roles = to.meta.roles as string[] | undefined
  if (roles && !roles.includes(user.value.role)) {
    return navigateTo('/')
  }
})
