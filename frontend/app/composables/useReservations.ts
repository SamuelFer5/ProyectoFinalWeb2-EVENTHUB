// Reservaciones y entradas digitales.
export const useReservations = () => {
  const { request } = useApi()

  const reserve = async (eventId: string, quantity: number) =>
    (await request<any>(`/events/${eventId}/reservations`, { method: 'POST', body: { quantity } })).data

  const listMine = (query: Record<string, any> = {}) => request<any>('/reservations/mine', { query })

  const cancel = async (id: string) =>
    (await request<any>(`/reservations/${id}/cancel`, { method: 'PATCH' })).data

  const listByEvent = (eventId: string, query: Record<string, any> = {}) =>
    request<any>(`/events/${eventId}/reservations`, { query })

  const listAll = (query: Record<string, any> = {}) => request<any>('/reservations', { query })

  const myTickets = async () => (await request<any>('/tickets/mine')).data

  const verifyTicket = async (code: string) => (await request<any>(`/tickets/code/${code}`)).data

  const checkIn = async (code: string) =>
    (await request<any>(`/tickets/code/${code}/check-in`, { method: 'PATCH' })).data

  return { reserve, listMine, cancel, listByEvent, listAll, myTickets, verifyTicket, checkIn }
}
