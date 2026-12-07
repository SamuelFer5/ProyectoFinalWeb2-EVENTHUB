<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['organizer', 'admin'] })

const { listMine } = useEvents()
const events = ref<any[]>([])
const pagination = ref()
const status = ref('')

async function load(page = 1) {
  const res = await listMine({ page, status: status.value, limit: 15 })
  events.value = res.data
  pagination.value = res.pagination
}

onMounted(() => load())
</script>

<template>
  <div>
    <div class="page-header">
      <h1>Mis eventos</h1>
      <NuxtLink to="/organizer/events/new" class="btn">Crear evento</NuxtLink>
    </div>

    <div class="card">
      <select v-model="status" class="status-filter" @change="load()">
        <option value="">Todos los estados</option>
        <option value="draft">Borradores</option>
        <option value="published">Publicados</option>
        <option value="cancelled">Cancelados</option>
      </select>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Evento</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Disponibles</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in events" :key="e.id">
              <td>{{ e.title }}</td>
              <td>{{ formatDate(e.date) }}</td>
              <td><span :class="['badge', e.status]">{{ STATUS_LABELS[e.status] }}</span></td>
              <td>{{ e.availableSpots }} / {{ e.capacity }}</td>
              <td><NuxtLink :to="`/organizer/events/${e.id}`" class="btn small outline">Administrar</NuxtLink></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="events.length === 0" class="empty">Todavia no has creado eventos.</p>
      <PaginationBar :pagination="pagination" @change="load" />
    </div>
  </div>
</template>

<style scoped>
.status-filter {
  max-width: 240px;
  margin-bottom: 1rem;
}
</style>
