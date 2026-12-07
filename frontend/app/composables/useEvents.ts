// Llamadas a la API de eventos y categorias.
export const useEvents = () => {
  const { request } = useApi()

  // Quita filtros vacios antes de mandarlos como query string.
  function cleanQuery(query: Record<string, any>) {
    const result: Record<string, any> = {}
    for (const [key, value] of Object.entries(query)) {
      if (value !== '' && value !== null && value !== undefined) result[key] = value
    }
    return result
  }

  const listPublic = (query: Record<string, any> = {}) =>
    request<any>('/events', { query: cleanQuery(query) })

  const listMine = (query: Record<string, any> = {}) =>
    request<any>('/events/mine', { query: cleanQuery(query) })

  const listAll = (query: Record<string, any> = {}) =>
    request<any>('/events/admin/all', { query: cleanQuery(query) })

  const getById = async (id: string) => (await request<any>(`/events/${id}`)).data

  const create = async (body: any) => (await request<any>('/events', { method: 'POST', body })).data

  const update = async (id: string, body: any) =>
    (await request<any>(`/events/${id}`, { method: 'PATCH', body })).data

  const publish = async (id: string) => (await request<any>(`/events/${id}/publish`, { method: 'PATCH' })).data

  const cancel = async (id: string) => (await request<any>(`/events/${id}/cancel`, { method: 'PATCH' })).data

  const uploadImage = async (id: string, file: File) => {
    const form = new FormData()
    form.append('image', file)
    return (await request<any>(`/events/${id}/image`, { method: 'POST', body: form })).data
  }

  const listCategories = async (includeInactive = false) =>
    (await request<any>('/categories', { query: includeInactive ? { includeInactive: 'true' } : {} })).data

  return { listPublic, listMine, listAll, getById, create, update, publish, cancel, uploadImage, listCategories, cleanQuery }
}
