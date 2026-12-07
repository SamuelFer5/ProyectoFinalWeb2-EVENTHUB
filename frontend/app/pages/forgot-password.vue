<script setup lang="ts">
const { forgotPassword } = useAuth()
const email = ref('')
const message = ref('')
const error = ref('')
const loading = ref(false)

async function onSubmit() {
  error.value = ''
  loading.value = true
  try {
    message.value = await forgotPassword(email.value)
  } catch (err: any) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="card auth-box">
    <h1>Recuperar contrasena</h1>
    <p class="muted">Te enviaremos un enlace de un solo uso para crear una nueva contrasena.</p>
    <form class="form" @submit.prevent="onSubmit">
      <div class="field">
        <label for="email">Correo</label>
        <input id="email" v-model="email" type="email" required>
      </div>
      <AlertMessage type="error" :message="error" />
      <AlertMessage type="success" :message="message" />
      <button class="btn block" :disabled="loading">Enviar enlace</button>
      <NuxtLink to="/login">Volver al login</NuxtLink>
    </form>
  </div>
</template>
