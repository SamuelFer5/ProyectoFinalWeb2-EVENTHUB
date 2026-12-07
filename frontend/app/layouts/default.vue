<script setup lang="ts">
const { user, isLoggedIn, hasRole, logout } = useAuth()
const menuOpen = ref(false)
const route = useRoute()

watch(() => route.fullPath, () => {
  menuOpen.value = false
})
</script>

<template>
  <div class="layout">
    <header class="header">
      <div class="container header-inner">
        <NuxtLink to="/" class="brand">EventHub</NuxtLink>

        <button class="menu-toggle" aria-label="Abrir menu" @click="menuOpen = !menuOpen">☰</button>

        <nav :class="['nav', { open: menuOpen }]">
          <NuxtLink to="/">Eventos</NuxtLink>
          <template v-if="hasRole('attendee')">
            <NuxtLink to="/my/reservations">Mis reservaciones</NuxtLink>
          </template>
          <template v-if="hasRole('organizer', 'admin')">
            <NuxtLink to="/organizer">Panel organizador</NuxtLink>
            <NuxtLink to="/organizer/check-in">Validar entradas</NuxtLink>
          </template>
          <NuxtLink v-if="hasRole('admin')" to="/admin">Administracion</NuxtLink>

          <template v-if="isLoggedIn">
            <NuxtLink to="/profile" class="user-name">{{ user?.name }}</NuxtLink>
            <button class="btn small outline" @click="logout">Salir</button>
          </template>
          <template v-else>
            <NuxtLink to="/login">Iniciar sesion</NuxtLink>
            <NuxtLink to="/register" class="btn small">Crear cuenta</NuxtLink>
          </template>
        </nav>
      </div>
    </header>

    <main class="container page">
      <slot />
    </main>

    <footer class="footer">
      <div class="container">EventHub · Proyecto Final Programacion en Ambiente Web II</div>
    </footer>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/scss/variables' as *;

.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: $white;
  border-bottom: 1px solid $border;
  position: sticky;
  top: 0;
  z-index: 10;
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  min-height: 60px;
}

.brand {
  font-size: 1.3rem;
  font-weight: 800;
  color: $primary;
}

.menu-toggle {
  border: none;
  background: none;
  font-size: 1.5rem;
  cursor: pointer;

  @include tablet {
    display: none;
  }
}

.nav {
  display: none;
  width: 100%;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.75rem 0 1rem;

  &.open {
    display: flex;
  }

  a {
    color: $text;
    font-weight: 500;

    &.router-link-exact-active {
      color: $primary;
    }
  }

  .btn:not(.outline) {
    color: $white;
  }

  @include tablet {
    display: flex;
    width: auto;
    flex-direction: row;
    align-items: center;
    padding: 0;
    gap: 1.1rem;
  }
}

.user-name {
  font-weight: 700 !important;
}

.footer {
  margin-top: auto;
  padding: 1.2rem 0;
  border-top: 1px solid $border;
  background: $white;
  color: $muted;
  font-size: 0.85rem;
}
</style>
