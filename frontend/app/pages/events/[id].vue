<script setup lang="ts">
const route = useRoute()
const { getById } = useEvents()
const { reserve } = useReservations()
const { isLoggedIn, hasRole } = useAuth()

const event = ref<any>(null)
const error = ref('')
const success = ref('')
const quantity = ref(1)
const reserving = ref(false)

const id = route.params.id as string
const isUpcoming = computed(() => event.value && new Date(event.value.date) > new Date())
const canReserve = computed(
  () => event.value?.status === 'published' && isUpcoming.value && event.value.availableSpots > 0,
)

async function load() {
  try {
    event.value = await getById(id)
  } catch (err: any) {
    error.value = err.message
  }
}

async function onReserve() {
  error.value = ''
  success.value = ''
  reserving.value = true
  try {
    await reserve(id, quantity.value)
    success.value = '¡Reservacion confirmada! Te enviamos un correo y tu entrada esta en "Mis reservaciones".'
    await load()
  } catch (err: any) {
    error.value = err.message
  } finally {
    reserving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <AlertMessage v-if="!event" type="error" :message="error" />

    <div v-if="event" class="detail">
      <div class="main">
        <div class="cover">
          <img v-if="event.imageUrl" :src="event.imageUrl" :alt="event.title">
        </div>
        <div class="card">
          <span class="badge">{{ event.category?.name }}</span>
          <span v-if="event.status !== 'published'" :class="['badge', event.status]">{{ STATUS_LABELS[event.status] }}</span>
          <h1>{{ event.title }}</h1>
          <p class="muted">Organiza: {{ event.organizer?.name }}</p>
          <p class="description">{{ event.description }}</p>
        </div>
        <ReviewSection :event-id="event.id" :event-date="event.date" />
      </div>

      <aside class="card side">
        <p><strong>📅 Fecha</strong><br>{{ formatDate(event.date) }}</p>
        <p><strong>📍 Lugar</strong><br>{{ event.location }}</p>
        <p><strong>💵 Precio</strong><br>{{ formatMoney(event.price) }}</p>
        <p><strong>🎟️ Disponibles</strong><br>{{ event.availableSpots }} de {{ event.capacity }}</p>

        <template v-if="canReserve">
          <div v-if="hasRole('attendee')" class="form">
            <div class="field">
              <label for="qty">Espacios</label>
              <input id="qty" v-model.number="quantity" type="number" min="1" :max="Math.min(10, event.availableSpots)">
            </div>
            <p class="muted">Total: {{ formatMoney(event.price * quantity) }}</p>
            <button class="btn block" :disabled="reserving" @click="onReserve">
              {{ reserving ? 'Reservando...' : 'Reservar' }}
            </button>
          </div>
          <NuxtLink v-else-if="!isLoggedIn" :to="`/login?redirect=/events/${event.id}`" class="btn block">
            Inicia sesion para reservar
          </NuxtLink>
          <p v-else class="muted">Solo las cuentas de asistente pueden reservar.</p>
        </template>
        <p v-else class="alert info">
          {{ !isUpcoming ? 'Este evento ya finalizo.' : event.status !== 'published' ? 'Este evento no esta disponible.' : 'Evento agotado.' }}
        </p>

        <AlertMessage type="success" :message="success" />
        <AlertMessage v-if="event" type="error" :message="error" />
      </aside>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.detail {
  display: grid;
  gap: 1.25rem;

  @include desktop {
    grid-template-columns: 2fr 1fr;
    align-items: start;
  }
}

.main {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.cover {
  border-radius: $radius;
  overflow: hidden;
  background: linear-gradient(135deg, $primary, #8f6cf0);
  min-height: 220px;

  img {
    width: 100%;
    max-height: 380px;
    object-fit: cover;
  }
}

.description {
  white-space: pre-line;
}

.side {
  @include desktop {
    position: sticky;
    top: 80px;
  }
}
</style>
