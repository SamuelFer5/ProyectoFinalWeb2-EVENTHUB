<script setup lang="ts">
definePageMeta({ middleware: 'auth', roles: ['organizer', 'admin'] })

const { create } = useEvents()
const error = ref('')
const loading = ref(false)

async function onSubmit(data: any) {
  error.value = ''
  loading.value = true
  try {
    const event = await create(data)
    await navigateTo(`/organizer/events/${event.id}`)
  } catch (err: any) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="card form-page">
    <h1>Crear evento</h1>
    <p class="muted">El evento se crea como borrador. Luego podras subir la imagen y publicarlo.</p>
    <AlertMessage type="error" :message="error" />
    <EventForm submit-label="Crear evento" :loading="loading" @submit="onSubmit" />
  </div>
</template>

<style scoped>
.form-page {
  max-width: 760px;
  margin: 0 auto;
}
</style>
