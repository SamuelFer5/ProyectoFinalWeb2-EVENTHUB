<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['admin'] })

const { admin } = useDashboard()
const stats = ref<any>(null)

const topEvents = computed(() =>
  (stats.value?.topEvents || []).map((e: any) => ({ label: e.title, value: e.spots })),
)

onMounted(async () => {
  stats.value = await admin()
})
</script>

<template>
  <div>
    <h1>Administracion</h1>
    <AdminNav />
    <template v-if="stats">
      <div class="grid cols-4">
        <StatCard label="Asistentes" :value="stats.users.attendee" />
        <StatCard label="Organizadores" :value="stats.users.organizer" />
        <StatCard label="Administradores" :value="stats.users.admin" />
        <StatCard label="Categorias" :value="stats.categories" />
        <StatCard label="Eventos publicados" :value="stats.events.published" :hint="`${stats.events.upcoming} proximos`" />
        <StatCard label="Borradores" :value="stats.events.draft" />
        <StatCard label="Eventos cancelados" :value="stats.events.cancelled" />
        <StatCard label="Reservaciones" :value="stats.reservations.confirmed" :hint="`${stats.reservations.cancelled} canceladas`" />
        <StatCard label="Espacios reservados" :value="stats.reservations.reservedSpots" />
        <StatCard label="Ingresos" :value="formatAmount(stats.reservations.revenue)" />
        <StatCard label="Comentarios" :value="stats.reviews.total" />
        <StatCard label="Comentarios ocultos" :value="stats.reviews.hidden" />
      </div>
      <div class="card section">
        <h2>Eventos con mas espacios reservados</h2>
        <BarChart :items="topEvents" />
      </div>
    </template>
  </div>
</template>

<style scoped>
.section {
  margin-top: 1.25rem;
}
</style>
