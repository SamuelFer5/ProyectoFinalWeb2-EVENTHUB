<script setup lang="ts">
defineProps<{ label: string; value: string | number; hint?: string }>()
</script>

<template>
  <div class="card stat">
    <span class="muted">{{ label }}</span>
    <strong>{{ value }}</strong>
    <small v-if="hint" class="muted">{{ hint }}</small>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.stat {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;

  strong {
    font-size: 1.6rem;
    color: $primary-dark;
  }
}
</style>
