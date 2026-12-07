<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['attendee'] })

const { listMine, cancel, myTickets } = useReservations()

const reservations = ref<any[]>([])
const tickets = ref<any[]>([])
const pagination = ref()
const status = ref('')
const tab = ref<'reservations' | 'tickets'>('tickets')
const error = ref('')
const message = ref('')

async function load(page = 1) {
  const res = await listMine({ page, status: status.value || undefined })
  reservations.value = res.data
  pagination.value = res.pagination
  tickets.value = await myTickets()
}

async function onCancel(id: string) {
  if (!confirm('¿Seguro que deseas cancelar esta reservacion?')) return
  error.value = ''
  message.value = ''
  try {
    await cancel(id)
    message.value = 'Reservacion cancelada. Te enviamos un correo de confirmacion.'
    await load()
  } catch (err: any) {
    error.value = err.message
  }
}

onMounted(() => load())
</script>

<template>
  <div>
    <div class="page-header">
      <h1>Mis reservaciones</h1>
      <div class="actions">
        <button :class="['btn small', { outline: tab !== 'tickets' }]" @click="tab = 'tickets'">Mis entradas</button>
        <button :class="['btn small', { outline: tab !== 'reservations' }]" @click="tab = 'reservations'">Historial</button>
      </div>
    </div>

    <AlertMessage type="error" :message="error" />
    <AlertMessage type="success" :message="message" />

    <template v-if="tab === 'tickets'">
      <div v-if="tickets.filter((t) => t.status === 'valid').length === 0" class="empty card">
        No tienes entradas vigentes. <NuxtLink to="/">Explora eventos</NuxtLink>
      </div>
      <div class="grid cols-2">
        <TicketCard v-for="ticket in tickets.filter((t) => t.status === 'valid')" :key="ticket.id" :ticket="ticket" />
      </div>
    </template>

    <div v-else class="card">
      <select v-model="status" class="status-filter" @change="load()">
        <option value="">Todas</option>
        <option value="confirmed">Confirmadas</option>
        <option value="cancelled">Canceladas</option>
      </select>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Evento</th>
              <th>Fecha</th>
              <th>Espacios</th>
              <th>Total</th>
              <th>Estado</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in reservations" :key="r.id">
              <td><NuxtLink :to="`/events/${r.event?.id}`">{{ r.event?.title }}</NuxtLink></td>
              <td>{{ formatDate(r.event?.date) }}</td>
              <td>{{ r.quantity }}</td>
              <td>{{ formatMoney(r.total) }}</td>
              <td><span :class="['badge', r.status]">{{ STATUS_LABELS[r.status] }}</span></td>
              <td>
                <button
                  v-if="r.status === 'confirmed' && new Date(r.event?.date) > new Date()"
                  class="btn small danger"
                  @click="onCancel(r.id)"
                >
                  Cancelar
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="reservations.length === 0" class="empty">Sin reservaciones.</p>
      <p class="muted">Las reservaciones se pueden cancelar hasta 24 horas antes del evento.</p>
      <PaginationBar :pagination="pagination" @change="load" />
    </div>
  </div>
</template>

<style scoped>
.status-filter {
  max-width: 220px;
  margin-bottom: 1rem;
}
</style>
