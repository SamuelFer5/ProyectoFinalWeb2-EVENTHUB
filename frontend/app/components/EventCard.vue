<script setup lang="ts">
defineProps<{ event: any }>()
</script>

<template>
  <NuxtLink :to="`/events/${event.id}`" class="event-card card">
    <div class="image">
      <img v-if="event.imageUrl" :src="event.imageUrl" :alt="event.title">
      <span v-else>{{ event.category?.name || 'Evento' }}</span>
    </div>
    <div class="body">
      <span class="badge">{{ event.category?.name }}</span>
      <h3>{{ event.title }}</h3>
      <p class="muted">📅 {{ formatDate(event.date) }}</p>
      <p class="muted">📍 {{ event.location }}</p>
      <div class="footer">
        <strong>{{ formatMoney(event.price) }}</strong>
        <span class="muted">{{ event.availableSpots }} espacios</span>
      </div>
      <p v-if="event.reviewsCount" class="rating">★ {{ event.averageRating }} ({{ event.reviewsCount }})</p>
    </div>
  </NuxtLink>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.event-card {
  padding: 0;
  overflow: hidden;
  color: $text;
  display: flex;
  flex-direction: column;
  transition: transform 0.15s;

  &:hover {
    transform: translateY(-2px);
    text-decoration: none;
  }
}

.image {
  height: 160px;
  background: linear-gradient(135deg, $primary, #8f6cf0);
  color: $white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.body {
  padding: 1rem;

  h3 {
    margin: 0.5rem 0;
  }

  p {
    margin: 0.2rem 0;
    font-size: 0.9rem;
  }
}

.footer {
  display: flex;
  justify-content: space-between;
  margin-top: 0.7rem;
}

.rating {
  color: $warning;
}
</style>
