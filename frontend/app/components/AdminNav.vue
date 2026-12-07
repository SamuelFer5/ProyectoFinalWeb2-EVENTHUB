<template>
  <nav class="admin-nav">
    <NuxtLink to="/admin">Resumen</NuxtLink>
    <NuxtLink to="/admin/users">Usuarios</NuxtLink>
    <NuxtLink to="/admin/events">Eventos</NuxtLink>
    <NuxtLink to="/admin/reservations">Reservaciones</NuxtLink>
    <NuxtLink to="/admin/categories">Categorias</NuxtLink>
    <NuxtLink to="/admin/reviews">Moderacion</NuxtLink>
  </nav>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.admin-nav {
  display: flex;
  gap: 0.5rem;
  overflow-x: auto;
  margin-bottom: 1.25rem;

  a {
    padding: 0.45rem 0.9rem;
    border-radius: 999px;
    background: $white;
    border: 1px solid $border;
    color: $text;
    white-space: nowrap;

    &.router-link-exact-active {
      background: $primary;
      border-color: $primary;
      color: $white;
    }
  }
}
</style>
