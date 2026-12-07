<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['admin'] })

const { listAll } = useReservations()
const reservations = ref<any[]>([])
const pagination = ref()
const status = ref('')

async function load(page = 1) {
  const res = await listAll({ page, ...(status.value ? { status: status.value } : {}) })
  reservations.value = res.data
  pagination.value = res.pagination
}

onMounted(() => load())
</script>

<template>
  <div>
    <h1>Reservaciones</h1>
    <AdminNav />
    <div class="card">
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
              <th>Asistente</th>
              <th>Espacios</th>
              <th>Total</th>
              <th>Estado</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in reservations" :key="r.id">
              <td>{{ r.event?.title }}</td>
              <td>{{ r.user?.name }} <br><small class="muted">{{ r.user?.email }}</small></td>
              <td>{{ r.quantity }}</td>
              <td>{{ formatMoney(r.total) }}</td>
              <td><span :class="['badge', r.status]">{{ STATUS_LABELS[r.status] }}</span></td>
              <td>{{ formatDate(r.createdAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="reservations.length === 0" class="empty">Sin reservaciones.</p>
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
