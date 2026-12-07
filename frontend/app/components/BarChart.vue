<script setup lang="ts">
// Grafico de barras sencillo hecho con CSS.
const props = defineProps<{ items: { label: string; value: number }[]; suffix?: string }>()
const max = computed(() => Math.max(1, ...props.items.map((item) => item.value)))
</script>

<template>
  <div class="chart">
    <p v-if="items.length === 0" class="empty">Sin datos para mostrar.</p>
    <div v-for="item in items" :key="item.label" class="row">
      <span class="label" :title="item.label">{{ item.label }}</span>
      <div class="bar-bg">
        <div class="bar" :style="{ width: `${(item.value / max) * 100}%` }" />
      </div>
      <span class="value">{{ item.value }}{{ suffix }}</span>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.row {
  display: grid;
  grid-template-columns: 110px 1fr 55px;
  gap: 0.6rem;
  align-items: center;
  margin-bottom: 0.5rem;
  font-size: 0.85rem;
}

.label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-bg {
  background: $primary-light;
  border-radius: 6px;
  height: 14px;
}

.bar {
  background: $primary;
  border-radius: 6px;
  height: 100%;
  min-width: 2px;
}

.value {
  text-align: right;
  font-weight: 600;
}
</style>
