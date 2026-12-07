<script setup lang="ts">
// Pagina que abre el QR de la entrada. Solo el organizador del evento (o admin) puede validarla.
definePageMeta({ middleware: 'auth', roles: ['organizer', 'admin'] })
const route = useRoute()
</script>

<template>
  <div class="verify">
    <h1>Verificacion de entrada</h1>
    <TicketCheckIn :code="route.params.code as string" />
  </div>
</template>

<style scoped>
.verify {
  max-width: 620px;
  margin: 0 auto;
}
</style>
