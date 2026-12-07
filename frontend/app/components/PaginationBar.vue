<script setup lang="ts">
const props = defineProps<{ pagination?: { page: number; totalPages: number; total: number } }>()
const emit = defineEmits<{ change: [page: number] }>()
</script>

<template>
  <div v-if="props.pagination && props.pagination.totalPages > 1" class="pagination">
    <button class="btn small outline" :disabled="props.pagination.page <= 1" @click="emit('change', props.pagination.page - 1)">
      Anterior
    </button>
    <span class="muted">Pagina {{ props.pagination.page }} de {{ props.pagination.totalPages }}</span>
    <button
      class="btn small outline"
      :disabled="props.pagination.page >= props.pagination.totalPages"
      @click="emit('change', props.pagination.page + 1)"
    >
      Siguiente
    </button>
  </div>
</template>

<style scoped>
.pagination {
  display: flex;
  gap: 1rem;
  align-items: center;
  justify-content: center;
  margin-top: 1.5rem;
}
</style>
