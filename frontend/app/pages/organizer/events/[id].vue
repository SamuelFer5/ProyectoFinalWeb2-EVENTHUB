<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['organizer', 'admin'] })

const route = useRoute()
const id = route.params.id as string
const { getById, update, publish, cancel, uploadImage } = useEvents()
const { listByEvent } = useReservations()

const event = ref<any>(null)
const reservations = ref<any[]>([])
const pagination = ref()
const message = ref('')
const error = ref('')
const saving = ref(false)
const formKey = ref(0)

const editable = computed(() => event.value && !['cancelled', 'completed'].includes(event.value.status))

async function load() {
  event.value = await getById(id)
  formKey.value += 1
  await loadReservations()
}

async function loadReservations(page = 1) {
  const res = await listByEvent(id, { page })
  reservations.value = res.data
  pagination.value = res.pagination
}

async function run(action: () => Promise<any>, okMessage: string) {
  error.value = ''
  message.value = ''
  saving.value = true
  try {
    event.value = await action()
    formKey.value += 1
    message.value = okMessage
    await loadReservations()
  } catch (err: any) {
    error.value = err.message
  } finally {
    saving.value = false
  }
}

const onSave = (data: any) => run(() => update(id, data), 'Cambios guardados')
const onPublish = () => run(() => publish(id), 'Evento publicado')

function onCancel() {
  if (!confirm('Se cancelaran todas las reservaciones y se notificara a los asistentes. ¿Continuar?')) return
  run(() => cancel(id), 'Evento cancelado')
}

function onImage(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0]
  if (file) run(() => uploadImage(id, file), 'Imagen actualizada')
}

onMounted(() => load().catch((err) => (error.value = err.message)))
</script>

<template>
  <div v-if="event">
    <div class="page-header">
      <div>
        <h1>{{ event.title }}</h1>
        <span :class="['badge', event.status]">{{ STATUS_LABELS[event.status] }}</span>
        <span class="muted"> · {{ event.availableSpots }} de {{ event.capacity }} disponibles</span>
      </div>
      <div class="actions">
        <NuxtLink :to="`/events/${event.id}`" class="btn outline small">Ver publico</NuxtLink>
        <button v-if="event.status === 'draft'" class="btn success small" :disabled="saving" @click="onPublish">Publicar</button>
        <button v-if="editable" class="btn danger small" :disabled="saving" @click="onCancel">Cancelar evento</button>
      </div>
    </div>

    <AlertMessage type="success" :message="message" />
    <AlertMessage type="error" :message="error" />

    <div class="grid cols-2 section">
      <div class="card">
        <h2>Datos del evento</h2>
        <EventForm v-if="editable" :key="formKey" :initial="event" submit-label="Guardar cambios" :loading="saving" @submit="onSave" />
        <p v-else class="muted">Un evento cancelado o finalizado no se puede editar.</p>
      </div>

      <div class="card">
        <h2>Imagen</h2>
        <img v-if="event.imageUrl" :src="event.imageUrl" alt="Imagen del evento" class="preview">
        <p v-else class="muted">Sin imagen.</p>
        <input v-if="editable" type="file" accept="image/jpeg,image/png,image/webp" :disabled="saving" @change="onImage">
        <small class="muted">JPG, PNG o WebP, maximo 5 MB. Se guarda en S3.</small>
      </div>
    </div>

    <div class="card section">
      <h2>Reservaciones</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Asistente</th>
              <th>Correo</th>
              <th>Espacios</th>
              <th>Total</th>
              <th>Estado</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in reservations" :key="r.id">
              <td>{{ r.user?.name }}</td>
              <td>{{ r.user?.email }}</td>
              <td>{{ r.quantity }}</td>
              <td>{{ formatMoney(r.total) }}</td>
              <td><span :class="['badge', r.status]">{{ STATUS_LABELS[r.status] }}</span></td>
              <td>{{ formatDate(r.createdAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="reservations.length === 0" class="empty">Sin reservaciones todavia.</p>
      <PaginationBar :pagination="pagination" @change="loadReservations" />
    </div>
  </div>
  <AlertMessage v-else type="error" :message="error" />
</template>

<style scoped>
.section {
  margin-top: 1.25rem;
}

.preview {
  border-radius: 8px;
  margin-bottom: 0.75rem;
  max-height: 240px;
  object-fit: cover;
  width: 100%;
}
</style>
