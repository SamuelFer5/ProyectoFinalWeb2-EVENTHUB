<script setup lang="ts">
defineProps<{ ticket: any }>()
</script>

<template>
  <div class="ticket card">
    <img :src="ticket.qrCode" alt="Codigo QR de la entrada" class="qr">
    <div>
      <h3>{{ ticket.event?.title }}</h3>
      <p class="muted">📅 {{ formatDate(ticket.event?.date) }}</p>
      <p class="muted">📍 {{ ticket.event?.location }}</p>
      <p>Asistente: <strong>{{ ticket.user?.name }}</strong></p>
      <p>Espacios: {{ ticket.quantity }} · Reservada el {{ formatDate(ticket.createdAt) }}</p>
      <p><span :class="['badge', ticket.status]">{{ STATUS_LABELS[ticket.status] }}</span></p>
      <small class="muted code">Codigo: {{ ticket.code }}</small>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.ticket {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: center;

  @include tablet {
    flex-direction: row;
    align-items: flex-start;
  }

  p {
    margin: 0.2rem 0;
  }
}

.qr {
  width: 170px;
  height: 170px;
  border: 1px solid $border;
  border-radius: 8px;
}

.code {
  word-break: break-all;
}
</style>
