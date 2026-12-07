export function formatDate(value?: string | Date) {
  if (!value) return ''
  return new Date(value).toLocaleString('es-CR', { dateStyle: 'medium', timeStyle: 'short' })
}

export function formatAmount(value = 0) {
  return new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 0 }).format(value)
}

// Para precios de eventos: 0 se muestra como "Gratis".
export function formatMoney(value = 0) {
  return value ? formatAmount(value) : 'Gratis'
}

// Convierte una fecha a formato aceptado por <input type="datetime-local">.
export function toInputDate(value?: string) {
  if (!value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export const STATUS_LABELS: Record<string, string> = {
  draft: 'Borrador',
  published: 'Publicado',
  cancelled: 'Cancelado',
  completed: 'Finalizado',
  confirmed: 'Confirmada',
  valid: 'Valida',
  used: 'Usada',
}

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  organizer: 'Organizador',
  attendee: 'Asistente',
}
