<script setup lang="ts">
const { listPublic, listCategories } = useEvents()

const categories = ref<any[]>([])
const events = ref<any[]>([])
const pagination = ref()
const loading = ref(false)
const error = ref('')

const filters = reactive({
  search: '',
  category: '',
  location: '',
  dateFrom: '',
  dateTo: '',
  free: '',
  sort: 'date_asc',
  page: 1,
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await listPublic({
      ...filters,
      dateFrom: filters.dateFrom ? new Date(filters.dateFrom).toISOString() : '',
      dateTo: filters.dateTo ? new Date(`${filters.dateTo}T23:59:59`).toISOString() : '',
      limit: 9,
    })
    events.value = res.data
    pagination.value = res.pagination
  } catch (err: any) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function search() {
  filters.page = 1
  load()
}

function changePage(page: number) {
  filters.page = page
  load()
}

function clearFilters() {
  Object.assign(filters, { search: '', category: '', location: '', dateFrom: '', dateTo: '', free: '', sort: 'date_asc', page: 1 })
  load()
}

onMounted(async () => {
  categories.value = await listCategories().catch(() => [])
  load()
})
</script>

<template>
  <div>
    <section class="hero">
      <h1>Descubre eventos cerca de ti</h1>
      <p>Conciertos, talleres, conferencias y mas. Reserva tu espacio en segundos.</p>
    </section>

    <form class="card filters" @submit.prevent="search">
      <input v-model="filters.search" placeholder="Buscar por nombre o descripcion">
      <select v-model="filters.category">
        <option value="">Todas las categorias</option>
        <option v-for="cat in categories" :key="cat.id" :value="cat.id">{{ cat.name }}</option>
      </select>
      <input v-model="filters.location" placeholder="Ubicacion">
      <input v-model="filters.dateFrom" type="date" aria-label="Desde">
      <input v-model="filters.dateTo" type="date" aria-label="Hasta">
      <select v-model="filters.free">
        <option value="">Cualquier precio</option>
        <option value="true">Solo gratuitos</option>
      </select>
      <select v-model="filters.sort">
        <option value="date_asc">Fecha mas proxima</option>
        <option value="date_desc">Fecha mas lejana</option>
        <option value="price_asc">Menor precio</option>
        <option value="price_desc">Mayor precio</option>
        <option value="newest">Mas recientes</option>
      </select>
      <div class="actions">
        <button class="btn">Buscar</button>
        <button type="button" class="btn outline" @click="clearFilters">Limpiar</button>
      </div>
    </form>

    <AlertMessage type="error" :message="error" />
    <p v-if="loading" class="muted">Cargando eventos...</p>
    <div v-else-if="events.length === 0" class="empty card">No encontramos eventos con esos filtros.</div>
    <div v-else class="grid cols-3">
      <EventCard v-for="event in events" :key="event.id" :event="event" />
    </div>

    <PaginationBar :pagination="pagination" @change="changePage" />
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.hero {
  background: linear-gradient(135deg, $primary, #8f6cf0);
  color: $white;
  border-radius: $radius;
  padding: 2rem 1.5rem;
  margin-bottom: 1.25rem;

  p {
    margin: 0;
    opacity: 0.9;
  }
}

.filters {
  display: grid;
  gap: 0.75rem;
  grid-template-columns: 1fr;
  margin-bottom: 1.25rem;

  @include tablet {
    grid-template-columns: repeat(2, 1fr);
  }

  @include desktop {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
