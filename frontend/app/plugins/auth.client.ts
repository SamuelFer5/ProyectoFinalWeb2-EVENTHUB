// Al abrir la app se recupera el usuario si hay un token guardado.
export default defineNuxtPlugin(async () => {
  const { loadUser } = useAuth()
  await loadUser()
})
