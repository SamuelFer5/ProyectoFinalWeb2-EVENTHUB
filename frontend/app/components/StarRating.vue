<script setup lang="ts">
// Muestra estrellas; si no es readonly permite elegir la calificacion.
const model = defineModel<number>({ default: 0 })
defineProps<{ readonly?: boolean }>()
</script>

<template>
  <span class="stars">
    <button
      v-for="n in 5"
      :key="n"
      type="button"
      :class="{ active: n <= model }"
      :disabled="readonly"
      :aria-label="`${n} estrellas`"
      @click="model = n"
    >★</button>
  </span>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.stars button {
  border: none;
  background: none;
  font-size: 1.3rem;
  color: #d3d5de;
  cursor: pointer;
  padding: 0 1px;

  &.active {
    color: $warning;
  }

  &:disabled {
    cursor: default;
  }
}
</style>
