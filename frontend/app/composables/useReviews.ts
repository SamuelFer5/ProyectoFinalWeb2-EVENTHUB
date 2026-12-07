// Comentarios y calificaciones.
export const useReviews = () => {
  const { request } = useApi()

  const listByEvent = (eventId: string, page = 1) =>
    request<any>(`/events/${eventId}/reviews`, { query: { page, limit: 10 } })

  const create = async (eventId: string, body: { rating: number; comment: string }) =>
    (await request<any>(`/events/${eventId}/reviews`, { method: 'POST', body })).data

  const update = async (id: string, body: { rating?: number; comment?: string }) =>
    (await request<any>(`/reviews/${id}`, { method: 'PATCH', body })).data

  const remove = (id: string) => request(`/reviews/${id}`, { method: 'DELETE' })

  const listAll = (query: Record<string, any> = {}) => request<any>('/reviews', { query })

  const moderate = async (id: string, isHidden: boolean) =>
    (await request<any>(`/reviews/${id}/moderate`, { method: 'PATCH', body: { isHidden } })).data

  return { listByEvent, create, update, remove, listAll, moderate }
}
