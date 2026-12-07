<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { user, updateProfile } = useAuth()
const { request } = useApi()
const name = ref(user.value?.name || '')
const message = ref('')
const error = ref('')

async function onSave() {
  error.value = ''
  message.value = ''
  try {
    await updateProfile(name.value)
    message.value = 'Perfil actualizado'
  } catch (err: any) {
    error.value = err.message
  }
}

async function logoutAll() {
  await request('/auth/logout-all', { method: 'POST' })
  message.value = 'Se cerraron las sesiones en todos los dispositivos'
}
</script>

<template>
  <div class="card auth-box">
    <h1>Mi perfil</h1>
    <p class="muted">{{ user?.email }} · {{ ROLE_LABELS[user?.role || ''] }}</p>
    <form class="form" @submit.prevent="onSave">
      <div class="field">
        <label for="name">Nombre</label>
        <input id="name" v-model="name" required minlength="2">
      </div>
      <AlertMessage type="error" :message="error" />
      <AlertMessage type="success" :message="message" />
      <button class="btn">Guardar</button>
    </form>
    <hr>
    <button class="btn outline small" @click="logoutAll">Cerrar sesion en todos los dispositivos</button>
  </div>
</template>
