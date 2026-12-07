// Administracion de usuarios y categorias (solo rol admin).
export const useAdmin = () => {
  const { request } = useApi()
  const { cleanQuery } = useEvents()

  const listUsers = (query: Record<string, any> = {}) => request<any>('/users', { query: cleanQuery(query) })

  const updateUser = async (id: string, body: { role?: string; isActive?: boolean }) =>
    (await request<any>(`/users/${id}`, { method: 'PATCH', body })).data

  const createCategory = async (body: { name: string; description: string }) =>
    (await request<any>('/categories', { method: 'POST', body })).data

  const updateCategory = async (id: string, body: any) =>
    (await request<any>(`/categories/${id}`, { method: 'PATCH', body })).data

  const deleteCategory = (id: string) => request(`/categories/${id}`, { method: 'DELETE' })

  return { listUsers, updateUser, createCategory, updateCategory, deleteCategory }
}
