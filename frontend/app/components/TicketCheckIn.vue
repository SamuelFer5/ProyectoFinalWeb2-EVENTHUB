<script setup lang="ts">
// Muestra el estado de una entrada y permite registrar el ingreso (una sola vez).
const props = defineProps<{ code: string }>()
const { verifyTicket, checkIn } = useReservations()

const ticket = ref<any>(null)
const error = ref('')
const message = ref('')

async function load() {
  error.value = ''
  message.value = ''
  ticket.value = null
  try {
    ticket.value = await verifyTicket(props.code)
  } catch (err: any) {
    error.value = err.message
  }
}

async function onCheckIn() {
  error.value = ''
  try {
    ticket.value = await checkIn(props.code)
    message.value = 'Ingreso registrado. ¡Bienvenido!'
  } catch (err: any) {
    error.value = err.message
  }
}

watch(() => props.code, load, { immediate: true })
</script>

<template>
  <div class="card">
    <AlertMessage type="error" :message="error" />
    <AlertMessage type="success" :message="message" />
    <div v-if="ticket">
      <h2>{{ ticket.event?.title }}</h2>
      <p>Asistente: <strong>{{ ticket.user?.name }}</strong> ({{ ticket.user?.email }})</p>
      <p>Espacios: {{ ticket.quantity }}</p>
      <p>Estado: <span :class="['badge', ticket.status]">{{ STATUS_LABELS[ticket.status] }}</span></p>
      <p v-if="ticket.usedAt" class="muted">Usada el {{ formatDate(ticket.usedAt) }}</p>
      <button v-if="ticket.status === 'valid'" class="btn success" @click="onCheckIn">Registrar ingreso</button>
    </div>
  </div>
</template>
