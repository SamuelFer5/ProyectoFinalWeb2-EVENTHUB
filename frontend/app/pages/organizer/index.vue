<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['organizer', 'admin'] })

const { organizer } = useDashboard()
const { generate, list, downloadUrl } = useReports()

const stats = ref<any>(null)
const reports = ref<any[]>([])
const generating = ref(false)
const reportMessage = ref('')
const reportError = ref('')

const byDay = computed(() =>
  (stats.value?.reservationsByDay || []).map((d: any) => ({ label: d.date, value: d.spots })),
)
const occupancy = computed(() =>
  (stats.value?.events || []).map((e: any) => ({ label: e.title, value: e.occupancyRate })),
)

async function loadReports() {
  reports.value = (await list()).data
}

async function onGenerate() {
  reportError.value = ''
  reportMessage.value = ''
  generating.value = true
  try {
    const result = await generate()
    reportMessage.value = 'Reporte generado por la funcion serverless.'
    if (result.downloadUrl) window.open(result.downloadUrl, '_blank')
    await loadReports()
  } catch (err: any) {
    reportError.value = err.message
  } finally {
    generating.value = false
  }
}

async function onDownload(id: string) {
  window.open(await downloadUrl(id), '_blank')
}

onMounted(async () => {
  stats.value = await organizer()
  await loadReports().catch(() => {})
})
</script>

<template>
  <div v-if="stats">
    <div class="page-header">
      <h1>Panel del organizador</h1>
      <div class="actions">
        <NuxtLink to="/organizer/events" class="btn outline">Mis eventos</NuxtLink>
        <NuxtLink to="/organizer/events/new" class="btn">Crear evento</NuxtLink>
      </div>
    </div>

    <div class="grid cols-4">
      <StatCard label="Eventos creados" :value="stats.totals.totalEvents" />
      <StatCard label="Eventos activos" :value="stats.totals.activeEvents" />
      <StatCard label="Reservaciones" :value="stats.totals.confirmedReservations" :hint="`${stats.totals.cancelledReservations} canceladas`" />
      <StatCard label="Ocupacion" :value="`${stats.totals.occupancyRate}%`" :hint="`${stats.totals.reservedSpots} de ${stats.totals.totalCapacity} espacios`" />
      <StatCard label="Espacios disponibles" :value="stats.totals.availableSpots" />
      <StatCard label="Borradores" :value="stats.totals.draftEvents" />
      <StatCard label="Cancelados" :value="stats.totals.cancelledEvents" />
      <StatCard label="Ingresos" :value="formatAmount(stats.totals.revenue)" />
    </div>

    <div class="grid cols-2 section">
      <div class="card">
        <h2>Espacios reservados por dia (30 dias)</h2>
        <BarChart :items="byDay" />
      </div>
      <div class="card">
        <h2>Ocupacion por evento</h2>
        <BarChart :items="occupancy" suffix="%" />
      </div>
    </div>

    <div class="grid cols-2 section">
      <div class="card">
        <h2>Proximos eventos</h2>
        <p v-if="stats.upcomingEvents.length === 0" class="empty">No tienes eventos proximos publicados.</p>
        <ul>
          <li v-for="e in stats.upcomingEvents" :key="e.id">
            <NuxtLink :to="`/organizer/events/${e.id}`">{{ e.title }}</NuxtLink>
            <span class="muted"> · {{ formatDate(e.date) }}</span>
          </li>
        </ul>
      </div>

      <div class="card">
        <div class="page-header">
          <h2>Reportes</h2>
          <button class="btn small" :disabled="generating" @click="onGenerate">
            {{ generating ? 'Generando...' : 'Generar reporte CSV' }}
          </button>
        </div>
        <AlertMessage type="success" :message="reportMessage" />
        <AlertMessage type="error" :message="reportError" />
        <p class="muted">Tambien se genera uno automatico cada dia a las 11:00 PM y se envia a tu correo.</p>
        <div class="table-wrap">
          <table>
            <tbody>
              <tr v-for="r in reports" :key="r.id">
                <td>{{ formatDate(r.createdAt) }}</td>
                <td><span class="badge">{{ r.type === 'daily' ? 'Diario' : 'Manual' }}</span></td>
                <td>{{ r.eventsCount }} eventos</td>
                <td><button class="btn small outline" @click="onDownload(r.id)">Descargar</button></td>
              </tr>
            </tbody>
          </table>
        </div>
        <p v-if="reports.length === 0" class="empty">Aun no hay reportes.</p>
      </div>
    </div>

    <div class="card section">
      <h2>Detalle por evento</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Evento</th>
              <th>Fecha</th>
              <th>Estado</th>
              <th>Capacidad</th>
              <th>Reservados</th>
              <th>Disponibles</th>
              <th>Ocupacion</th>
              <th>Calificacion</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in stats.events" :key="e.id">
              <td><NuxtLink :to="`/organizer/events/${e.id}`">{{ e.title }}</NuxtLink></td>
              <td>{{ formatDate(e.date) }}</td>
              <td><span :class="['badge', e.status]">{{ STATUS_LABELS[e.status] }}</span></td>
              <td>{{ e.capacity }}</td>
              <td>{{ e.reserved }}</td>
              <td>{{ e.availableSpots }}</td>
              <td>{{ e.occupancyRate }}%</td>
              <td>★ {{ e.averageRating }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.section {
  margin-top: 1.25rem;
}
</style>
