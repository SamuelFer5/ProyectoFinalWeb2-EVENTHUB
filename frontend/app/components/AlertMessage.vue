<script setup lang="ts">
defineProps<{ type?: 'error' | 'success' | 'info'; message?: string }>()
</script>

<template>
  <p v-if="message" :class="['alert', type || 'info']">{{ message }}</p>
</template>
