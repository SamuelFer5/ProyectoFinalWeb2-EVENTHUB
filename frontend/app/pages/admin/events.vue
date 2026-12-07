<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['admin'] })

const { listAll } = useEvents()
const events = ref<any[]>([])
const pagination = ref()
const filters = reactive({ search: '', status: '' })

async function load(page = 1) {
  const res = await listAll({ ...filters, page, limit: 15 })
  events.value = res.data
  pagination.value = res.pagination
}

onMounted(() => load())
</script>

<template>
  <div>
    <h1>Eventos</h1>
    <AdminNav />
    <form class="card filters" @submit.prevent="load()">
      <input v-model="filters.search" placeholder="Buscar evento">
      <select v-model="filters.status">
        <option value="">Todos los estados</option>
        <option value="draft">Borradores</option>
        <option value="published">Publicados</option>
        <option value="cancelled">Cancelados</option>
      </select>
      <button class="btn">Filtrar</button>
    </form>
    <div class="card">
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Evento</th>
              <th>Organizador</th>
              <th>Categoria</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Disponibles</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in events" :key="e.id">
              <td>{{ e.title }}</td>
              <td>{{ e.organizer?.name }}</td>
              <td>{{ e.category?.name }}</td>
              <td>{{ formatDate(e.date) }}</td>
              <td><span :class="['badge', e.status]">{{ STATUS_LABELS[e.status] }}</span></td>
              <td>{{ e.availableSpots }} / {{ e.capacity }}</td>
              <td><NuxtLink :to="`/organizer/events/${e.id}`" class="btn small outline">Ver</NuxtLink></td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :pagination="pagination" @change="load" />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.filters {
  display: grid;
  gap: 0.75rem;
  margin-bottom: 1rem;

  @include tablet {
    grid-template-columns: 2fr 1fr auto;
  }
}
</style>
