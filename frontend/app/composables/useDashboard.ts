// Estadisticas para los paneles (vienen de agregaciones en MongoDB).
export const useDashboard = () => {
  const { request } = useApi()

  const organizer = async () => (await request<any>('/dashboard/organizer')).data
  const admin = async () => (await request<any>('/dashboard/admin')).data

  return { organizer, admin }
}
